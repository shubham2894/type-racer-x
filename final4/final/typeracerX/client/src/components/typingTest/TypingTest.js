import React, { useEffect, useState, useRef } from "react";
import { useSelector, useDispatch, connect } from "react-redux";
import {
  generateWords,
  incrementWord,
  classifyWord,
  spellCheck,
  resetTest,
  selectWords,
  selectWordIndex,
  selectFinished,
  selectStats,
  startTyping,
  endRace,
  startRace as startRaceAction,
  selectWaitingForPlayers,
  startCountdown,
  resetCountdown,
  selectCountdownActive,
} from "./typingTestSlice.js";
import Word from "./../word/Word.js";
import Car from "./../Car.js";
import styles from "./TypingTest.module.css";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";
import car1 from "./../../assets/images/car1.png";
import car2 from "./../../assets/images/car2.png";
import car3 from "./../../assets/images/car3.png";
import car4 from "./../../assets/images/car4.png";

const wordCount = 20;
const trackLength = 750;
const RACE_DURATION = 20 * 1000;

function TypingTest({ currentTheme, theme }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const words = useSelector(selectWords);
  const wordIndex = useSelector(selectWordIndex);
  const finished = useSelector(selectFinished);
  const stats = useSelector(selectStats);
  const raceStarted = useSelector((state) => state.typingTest.raceStarted);
  const waitingForPlayers = useSelector(selectWaitingForPlayers);
  const countdownActive = useSelector(selectCountdownActive);
  const reduxUserId = useSelector((state) => state.auth?.user?._id);

  const inputRef = useRef();
  const socket = useRef(null);
  const [inputVal, setInputVal] = useState("");
  const [carPosition, setCarPosition] = useState(0);
  const [players, setPlayers] = useState({});
  const [scrolled, setScrolled] = useState(false);
  const [raceEnded, setRaceEnded] = useState(false);
  const [winnerId, setWinnerId] = useState(null);
  const [timer, setTimer] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [waitingMessage, setWaitingMessage] = useState("Waiting for players...");
  const [rewardMessage, setRewardMessage] = useState(null);
  const [userId, setUserId] = useState(reduxUserId);
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    if (!userId) {
      fetch("http://localhost:6005/auth/user", { credentials: "include" })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch user");
          return res.json();
        })
        .then((data) => {
          console.log("Fetched userId:", data.user._id);
          setUserId(data.user._id);
        })
        .catch((err) => console.error("Error fetching user:", err));
    }

    fetch("http://localhost:6005/inventory", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch inventory");
        return res.json();
      })
      .then((data) => {
        console.log("Inventory fetched:", data.inventory);
        setInventory(data.inventory || []);
      })
      .catch((err) => console.error("Error fetching inventory:", err));
  }, [userId]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if ((raceStarted && !raceEnded) || countdownActive) {
        const message = "If you close the tab, you will lose the race, and your opponent will win. Are you sure?";
        e.preventDefault();
        e.returnValue = message;
        return message;
      }
    };

    if ((raceStarted && !raceEnded) || countdownActive) {
      window.addEventListener("beforeunload", handleBeforeUnload);
    }

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [raceStarted, raceEnded, countdownActive]);

  useEffect(() => {
    if (!socket.current) {
      socket.current = io("http://localhost:6005", { forceNew: false });
      socket.current.on("connect", () => {
        console.log("Socket connected:", socket.current.id);
        if (userId) {
          console.log("Sending userId to server:", userId);
          socket.current.emit("setUserId", userId);
        } else {
          fetch("http://localhost:6005/auth/user", { credentials: "include" })
            .then((res) => {
              if (!res.ok) throw new Error("Failed to fetch user");
              return res.json();
            })
            .then((data) => {
              setUserId(data.user._id);
              socket.current.emit("setUserId", data.user._id);
            })
            .catch((err) => console.error("Error fetching user:", err));
        }
      });

      socket.current.on("updatePlayers", (updatedPlayers) => {
        console.log("Players updated:", Object.keys(updatedPlayers).length);
        setPlayers(updatedPlayers);
        if (Object.keys(updatedPlayers).length < 2 && !raceStarted) {
          setWaitingMessage("Waiting for players...");
        }
      });

      socket.current.on("countdown", (value) => {
        console.log("Countdown received:", value);
        if (value !== "Go!" && !countdownActive) {
          dispatch(startCountdown());
        }
        setCountdown(value);
        if (value === "Go!") {
          setWaitingMessage(null);
        }
      });

      socket.current.on("startRace", (startTime) => {
        console.log("Race started at:", startTime);
        dispatch(startRaceAction(startTime));
        startRaceTimer(startTime);
      });

      socket.current.on("raceReset", (message) => {
        console.log("Race reset:", message);
        setWaitingMessage(message);
        setCountdown(null);
        setRaceEnded(false);
        setPlayers({});
        dispatch(resetTest());
        dispatch(resetCountdown());
      });

      socket.current.on("endRaceAndCalculate", ({ winnerId, endTime }) => {
        console.log("Race ended. Winner:", winnerId, "End Time:", endTime);
        setRaceEnded(true);
        setWinnerId(winnerId);
        clearTimeout(timer);
        const isWinner = winnerId === socket.current.id;
        dispatch(endRace({ endTime, isWinner }));
        if (!isWinner) {
          navigate("/results");
        }
      });

      socket.current.on("rewardUpdate", ({ message, newBalance }) => {
        console.log("Reward received:", message, "New Balance:", newBalance);
        setRewardMessage(message);
        navigate("/results");
      });
    }

    dispatch(generateWords());
    if (!scrolled) {
      window.scrollTo({ top: 100, behavior: "smooth" });
      setScrolled(true);
    }

    // Cleanup function to disconnect socket on unmount
    return () => {
      if (socket.current) {
        console.log("Disconnecting socket:", socket.current.id);
        socket.current.disconnect();
        socket.current = null; // Reset to prevent reconnection attempts
      }
      clearTimeout(timer);
    };
  }, [dispatch, scrolled, navigate, userId]);

  useEffect(() => {
    if (raceStarted) {
      const progress = stats.words.correct / 20;
      setCarPosition(progress * trackLength);
      if (socket.current) {
        socket.current.emit("playerProgress", { progress, correctWords: stats.words.correct });
      }
    }
    if (!finished && inputRef.current) {
      inputRef.current.focus();
    }
  }, [stats.words.correct, finished, raceStarted]);

  const startRaceTimer = (startTime) => {
    if (!timer) {
      const endTime = startTime + RACE_DURATION;
      const raceTimer = setTimeout(() => {
        setRaceEnded(true);
        if (socket.current) {
          socket.current.emit("raceFinishedWithTime", {
            playerId: socket.current.id,
            endTime,
            correctWords: stats.words.correct,
          });
        }
      }, endTime - Date.now());
      setTimer(raceTimer);
    }
  };

  const handleKeyDown = (e) => {
    if (!raceStarted || raceEnded) return;
    if (e.key === " " && inputVal) {
      dispatch(classifyWord({ index: wordIndex, input: inputVal.trim() }));
      dispatch(incrementWord());
      setInputVal("");
      if (wordIndex === wordCount - 1 && !raceEnded) {
        dispatch(generateWords());
      }
    }
  };

  const handleChange = (e) => {
    if (!raceStarted || raceEnded) return;
    setInputVal(e.target.value);
    dispatch(spellCheck({ input: e.target.value }));
  };

  const handleFirstKeyDown = (e) => {
    if (!words[wordIndex]?.focused || !raceStarted || raceEnded) return;
    dispatch(startTyping());
    handleKeyDown(e);
  };

  const handleInputChange = (e) => {
    if (!words[wordIndex]?.focused || !raceStarted || raceEnded) return;
    dispatch(startTyping());
    handleChange(e);
  };

  const redo = () => {
    dispatch(resetTest());
    dispatch(generateWords());
    setInputVal("");
    setCarPosition(0);
    setPlayers({});
    if (socket.current) {
      socket.current.emit("playerProgress", { progress: 0, correctWords: 0 });
    }
    setScrolled(false);
    setRaceEnded(false);
    setWinnerId(null);
    clearTimeout(timer);
    setTimer(null);
    setCountdown(null);
    setWaitingMessage("Waiting for players...");
    setRewardMessage(null);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 50);
  };

  const getPlayerCarImage = () => {
    const carImages = {
      1: car1,
      2: car2,
      3: car3,
      4: car4,
    };

    const usedItem = inventory.find((item) => item.isUsed);
    if (usedItem && carImages[usedItem.rewardId]) {
      return carImages[usedItem.rewardId];
    }
    return null; // Fallback to default emoji if no item is used or rewardId is invalid
  };

  return (
    <div className={styles.keywrapper}>
      <div className={styles.selectcontainer}>
        {waitingMessage && (
          <div className={styles.waitingMessage}>{waitingMessage}</div>
        )}
        {countdown && (
          <div className={styles.countdown}>{countdown}</div>
        )}
        {rewardMessage && (
          <div className={styles.rewardMessage}>{rewardMessage}</div>
        )}
        <div className={styles.raceTrack}>
          <div className={styles.track}>
            <Car position={carPosition} lane={1} image={getPlayerCarImage()} />
            {Object.keys(players).map((playerId, index) => {
              if (playerId !== socket.current?.id) {
                return (
                  <Car
                    key={index}
                    position={players[playerId].progress * trackLength}
                    lane={2}
                    image={null} // Opponent uses default emoji
                  />
                );
              }
              return null;
            })}
          </div>
        </div>

        <div className={styles.wordcontainer}>
          {!finished ? (
            <div className={styles.wordarea}>
              <div className={styles.words}>
                {words.map((word, index) => (
                  <Word
                    key={index}
                    focused={word.focused}
                    status={word.status}
                    text={word.text}
                    theme={currentTheme}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.resultarea} style={{ color: theme.text }}>
              <div className={styles.results}>
                <div className={styles.resultcol} aria-label="Words per minute">
                  <div className={styles.wpm}>{stats.wpm} WPM</div>
                </div>
                <div className={styles.resultcol}>
                  <div className={styles.accuracy}>{`${stats.accuracy}% accuracy`}</div>
                </div>
                <div className={styles.resultcol}>
                  <div className={styles.keystrokes}>
                    <span className={styles.correctresult}>{stats.keystrokes.correct}</span> |{" "}
                    <span className={styles.incorrectresult}>{stats.keystrokes.incorrect}</span> keystrokes
                  </div>
                </div>
                <div className={styles.resultcol}>
                  <div className={styles.wordresult}>
                    <span className={styles.correctresult}>{stats.words.correct}</span> |{" "}
                    <span className={styles.incorrectresult}>{stats.words.incorrect}</span> words
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`${styles.inputbar} ${currentTheme === "light" ? styles.light : styles.dark}`}>
          <input
            className={styles.typinginput}
            style={{ backgroundColor: theme.background, color: theme.text }}
            value={inputVal}
            onChange={handleInputChange}
            onKeyDown={handleFirstKeyDown}
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            aria-label="Typing input"
            ref={inputRef}
            disabled={!raceStarted || raceEnded}
          />
          <span className={styles.toolbar}>
            <button
              className={`${styles.redo} ${currentTheme === "light" ? styles.light : styles.dark}`}
              onClick={redo}
            >
              Redo
            </button>
          </span>
        </div>
      </div>

      {raceEnded && (
        <div className={styles.winnerAnnouncement}>
          {winnerId === socket.current?.id ? "You win! 🎉" : "Better luck next time!"}
        </div>
      )}
    </div>
  );
}

const mapStateToProps = (state) => ({
  currentTheme: state.themeProvider.current,
  theme: state.themeProvider.theme,
});

export default connect(mapStateToProps)(TypingTest);