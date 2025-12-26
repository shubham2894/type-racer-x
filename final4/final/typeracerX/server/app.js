require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");
require("./db/connection");
const PORT = 6005;
const session = require("express-session");
const passport = require("passport");
const OAuth2Strategy = require("passport-google-oauth20").Strategy;
const userdb = require("./model/userschema");
const bcrypt = require("bcrypt");
const http = require("http");
const socketIo = require("socket.io");

app.use(cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

app.use(express.json());

app.use(session({
    secret: process.env.SESSION_SECRET || "12345",
    resave: false,
    saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

const ensureAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({ message: "Not authenticated" });
};

/* Signup Route */
app.post("/signup", async (req, res) => {
    const { username, email, password } = req.body;
    try {
        let existingUser = await userdb.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new userdb({
            username,
            displayName: username,
            email,
            password: hashedPassword,
            balance: 100
        });
        await newUser.save();
        res.status(201).json({ message: "User registered successfully", user: newUser });
    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({ message: "Error registering user", error: error.message });
    }
});

/* Login Route */
app.post("/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await userdb.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "User not found" });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        req.login(user, (err) => {
            if (err) return res.status(500).json({ message: "Error logging in", error: err });
            req.session.balance = user.balance;
            res.status(200).json({ message: "Login successful", user });
        });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "Error logging in", error: error.message });
    }
});

/* Fetch Authenticated User */
app.get("/auth/user", ensureAuthenticated, (req, res) => {
    res.json({ user: req.user, balance: req.user.balance || 0 });
});

/* Google OAuth Strategy */
passport.use(new OAuth2Strategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback",
    scope: ["profile", "email"]
}, async (accessToken, refreshToken, profile, done) => {
    try {
        let user = await userdb.findOne({ googleId: profile.id });
        if (!user) {
            user = new userdb({
                googleId: profile.id,
                displayName: profile.displayName,
                email: profile.emails[0].value,
                image: profile.photos[0].value,
                balance: 100
            });
            await user.save();
        }
        return done(null, user);
    } catch (error) {
        return done(error, null);
    }
}));

passport.serializeUser((user, done) => {
    done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await userdb.findById(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

/* Google Auth Routes */
app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

app.get("/auth/google/callback", passport.authenticate("google", {
    successRedirect: "http://localhost:3000",
    failureRedirect: "http://localhost:3000/login"
}));

/* Logout Route */
app.get("/auth/logout", (req, res) => {
    req.logout((err) => {
        if (err) return res.status(500).json({ message: "Logout failed", error: err });
        req.session.destroy();
        res.json({ message: "Logged out successfully" });
    });
});

/* Socket.IO Setup */
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"]
    }
});

let players = {};
const RACE_DURATION = 20 * 1000;
let countdownInterval = null;
let raceStartTime = null;
let raceEndTimeout = null;
let lastRaceId = null;
let raceEnded = false;

io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);
    if (!players[socket.id]) {
        players[socket.id] = { progress: 0, correctWords: 0, endTime: null, wpm: 0 };
    }
    io.emit("updatePlayers", players);

    if (Object.keys(players).length >= 2 && !global.raceStarting) {
        console.log("Starting race: 2 or more players connected");
        global.raceStarting = true;
        if (countdownInterval) clearInterval(countdownInterval);
        startCountdown(io);
    } else if (Object.keys(players).length < 2) {
        io.emit("updatePlayers", players);
        console.log("Not enough players yet.");
    }

    socket.on("setUserId", (userId) => {
        if (players[socket.id]) {
            players[socket.id].userId = userId;
            console.log(`User ID ${userId} set for socket ${socket.id}, players:`, players);
        }
    });

    socket.on("playerProgress", (data) => {
        if (players[socket.id]) {
            players[socket.id].progress = data.progress;
            players[socket.id].correctWords = data.correctWords;
            io.emit("updatePlayers", players);
        }
    });

    socket.on("raceFinishedWithTime", (data) => {
        const { playerId, endTime, correctWords } = data;
        if (players[playerId]) {
            players[playerId].correctWords = Math.max(players[playerId].correctWords, correctWords);
            players[playerId].endTime = endTime;
            console.log(`Player ${playerId} finished with ${correctWords} correct words`);
            const allFinished = Object.values(players).every(p => p.endTime !== null);
            if (allFinished && !raceEnded) {
                console.log("All players finished, determining winner");
                clearTimeout(raceEndTimeout);
                determineWinner();
            }
        }
    });

    socket.on("playerForfeit", async ({ playerId }) => {
        console.log(`Player ${playerId} forfeited the race`);
        if (global.raceStarting && raceStartTime && !raceEnded) {
            const remainingPlayers = Object.keys(players).filter(id => id !== playerId);
            if (remainingPlayers.length === 1) {
                const winnerId = remainingPlayers[0];
                console.log(`Awarding win to remaining player: ${winnerId}`);
                await awardWinner(winnerId, lastRaceId);
                io.emit("endRaceAndCalculate", { winnerId, endTime: Date.now() });
                global.raceStarting = false;
                raceStartTime = null;
                raceEndTimeout = null;
                players = {};
                io.emit("updatePlayers", players);
                io.emit("raceReset", "Opponent forfeited. Race ended.");
            }
        }
    });

    socket.on("disconnect", () => {
        console.log(`Player disconnected: ${socket.id}, Remaining players:`, Object.keys(players).length - 1);
        if (global.raceStarting && raceStartTime && !raceEnded) {
            socket.emit("playerForfeit", { playerId: socket.id });
        }
        delete players[socket.id];
        io.emit("updatePlayers", players);
        if (Object.keys(players).length < 2 && global.raceStarting && raceStartTime) {
            console.log("Less than 2 players during active race, resetting...");
            global.raceStarting = false;
            if (countdownInterval) clearInterval(countdownInterval);
            if (raceEndTimeout) clearTimeout(raceEndTimeout);
            players = {};
            io.emit("updatePlayers", players);
            io.emit("raceReset", "Race interrupted. Not enough players. Waiting for more...");
        } else if (Object.keys(players).length < 2) {
            io.emit("updatePlayers", players);
            console.log("Waiting for more players, no reset needed.");
        }
    });
});

function startCountdown(io) {
    let countdown = 3;
    console.log("Starting countdown");
    lastRaceId = Date.now();
    raceEnded = false;
    countdownInterval = setInterval(() => {
        if (countdown > 0) {
            io.emit("countdown", countdown);
            console.log(`Countdown: ${countdown}`);
            countdown--;
        } else {
            io.emit("countdown", "Go!");
            console.log("Race started");
            clearInterval(countdownInterval);
            countdownInterval = null;
            raceStartTime = Date.now();
            io.emit("startRace", raceStartTime);
            raceEndTimeout = setTimeout(() => {
                console.log("Race timeout reached, determining winner");
                if (!raceEnded) {
                    determineWinner();
                }
            }, RACE_DURATION);
        }
    }, 1000);
}

async function determineWinner() {
    if (!raceStartTime || raceEnded) {
        console.log("No raceStartTime or race already ended, skipping winner determination");
        return;
    }
    raceEnded = true;
    const endTime = Date.now();
    let winnerId = null;
    let maxWpm = -1;

    Object.keys(players).forEach((id) => {
        const player = players[id];
        const finishTime = player.endTime || endTime;
        const timeElapsed = (finishTime - raceStartTime) / 60000;
        const wpm = timeElapsed > 0 ? Math.round(player.correctWords / timeElapsed) : 0;
        player.wpm = wpm;
        if (wpm > maxWpm) {
            maxWpm = wpm;
            winnerId = id;
        }
    });

    console.log(`Winner determined: ${winnerId} with WPM: ${maxWpm}`);
    if (winnerId) {
        await awardWinner(winnerId, lastRaceId);
    }

    io.emit("endRaceAndCalculate", { winnerId, endTime });
    global.raceStarting = false;
    raceStartTime = null;
    raceEndTimeout = null;
    players = {};
    io.emit("updatePlayers", players);
    console.log("Race ended, players reset");
}

async function awardWinner(winnerId, raceId, retries = 3) {
    try {
        const userId = players[winnerId]?.userId;
        console.log(`Awarding winner ${winnerId} with userId: ${userId} for race ${raceId}`);

        if (!userId) {
            console.log(`No userId for winner ${winnerId}, reward not awarded`);
            return;
        }

        const user = await userdb.findById(userId);
        if (!user) {
            console.log(`User ${userId} not found`);
            return;
        }

        if (user.lastAwardedRace === raceId) {
            console.log(`Winner ${winnerId} already awarded for race ${raceId}, skipping`);
            return;
        }

        const updatedUser = await userdb.findByIdAndUpdate(
            userId,
            { 
                $inc: { balance: 100 }, 
                $set: { lastAwardedRace: raceId }
            },
            { new: true }
        );

        if (!updatedUser && retries > 0) {
            console.log(`Retry attempt ${4 - retries} for winner ${winnerId}`);
            await new Promise(resolve => setTimeout(resolve, 500));
            return awardWinner(winnerId, raceId, retries - 1);
        }

        if (updatedUser) {
            console.log(`Awarded 100 coins to ${updatedUser.username || updatedUser.displayName}, new balance: ${updatedUser.balance}`);
            io.to(winnerId).emit("rewardUpdate", { 
                message: "You won! +100 coins", 
                newBalance: updatedUser.balance 
            });
        } else {
            console.error(`Failed to award winner ${winnerId}: User not found after retries`);
        }
    } catch (error) {
        console.error(`Error awarding winner ${winnerId}:`, error);
        if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, 500));
            return awardWinner(winnerId, raceId, retries - 1);
        }
    }
}

/* Additional Routes */
app.post("/auth/daily-reward", ensureAuthenticated, async (req, res) => {
    try {
        const user = await userdb.findById(req.user._id);
        const now = new Date();
        const lastDailyReward = new Date(user.lastDailyReward || 0);
        if (now - lastDailyReward < 24 * 60 * 60 * 1000) {
            return res.status(400).json({ message: "Daily reward already claimed today!" });
        }
        user.balance += 10;
        user.lastDailyReward = now;
        await user.save();
        res.json({ message: "Daily reward claimed!", newBalance: user.balance });
    } catch (error) {
        console.error("Error claiming reward:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

app.post("/redeem", ensureAuthenticated, async (req, res) => {
    const { cost, rewardId, img } = req.body;
    try {
        const user = await userdb.findById(req.user._id);
        if (user.balance < cost) {
            return res.status(400).json({ message: "Not enough balance!" });
        }
        const alreadyRedeemed = user.inventory.some(item => item.rewardId === rewardId);
        if (alreadyRedeemed) {
            return res.status(400).json({ message: "You have already redeemed this reward!" });
        }
        user.balance -= cost;
        user.inventory.push({ rewardId, img, cost, isUsed: false });
        await user.save();
        res.json({ 
            message: "Reward redeemed and added to inventory!", 
            newBalance: user.balance,
            inventory: user.inventory
        });
    } catch (error) {
        console.error("Error redeeming reward:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

app.get("/api/leaderboard", async (req, res) => {
    try {
        const leaderboard = await userdb.find({}, "displayName balance")
            .sort({ balance: -1 })
            .limit(10);
        if (!leaderboard.length) {
            return res.json({ message: "No leaderboard data available", data: [] });
        }
        res.json(leaderboard);
    } catch (error) {
        console.error("Error fetching leaderboard:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

server.listen(PORT, () => {
    console.log(`Server started at PORT ${PORT}`);
});

app.get("/inventory", ensureAuthenticated, async (req, res) => {
    try {
        const user = await userdb.findById(req.user._id).select("inventory balance");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json({ 
            inventory: user.inventory || [], 
            balance: user.balance 
        });
    } catch (error) {
        console.error("Error fetching inventory:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

app.post("/inventory/remove", ensureAuthenticated, async (req, res) => {
    const { rewardId } = req.body;
    try {
        const user = await userdb.findById(req.user._id);
        const item = user.inventory.find(i => i.rewardId === rewardId);
        if (!item) {
            return res.status(404).json({ message: "Item not found in inventory" });
        }
        if (!item.isUsed) {
            return res.status(400).json({ message: "Item is not in use" });
        }
        item.isUsed = false;
        await user.save();
        res.json({ 
            message: "Item removed from use", 
            inventory: user.inventory,
            balance: user.balance 
        });
    } catch (error) {
        console.error("Error removing item:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

app.post("/inventory/use", ensureAuthenticated, async (req, res) => {
    const { rewardId } = req.body;
    try {
        const user = await userdb.findById(req.user._id);
        const item = user.inventory.find(i => i.rewardId === rewardId);
        if (!item) {
            return res.status(404).json({ message: "Item not found in inventory" });
        }
        if (item.isUsed) {
            return res.status(400).json({ message: "Item is already in use" });
        }
        user.inventory.forEach(i => {
            if (i.rewardId !== rewardId) i.isUsed = false;
        });
        item.isUsed = true;
        await user.save();
        res.json({ 
            message: "Item is now in use, previous item unequipped", 
            inventory: user.inventory,
            balance: user.balance 
        });
    } catch (error) {
        console.error("Error using item:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});