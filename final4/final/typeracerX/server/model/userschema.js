


const mongoose = require("mongoose");

const userschema = new mongoose.Schema({
  googleId: { type: String, default: null },
  displayName: { type: String, default: null },
  username: { type: String, unique: true, sparse: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  image: { type: String, default: null },
  balance: { type: Number, default: 100 },
  lastDailyReward: { type: Date, default: null },
  lastAwardedRace: { type: Number, default: null },
  inventory: [{
    rewardId: { type: Number, required: true },
    img: { type: String, required: true },
    cost: { type: Number, required: true },
    redeemedAt: { type: Date, default: Date.now },
    isUsed: { type: Boolean, default: false }
  }]
}, { timestamps: true });

const userdb = mongoose.model("users", userschema);
module.exports = userdb;