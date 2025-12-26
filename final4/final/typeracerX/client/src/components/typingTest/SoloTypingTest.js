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
  setTimeLimit,
  finishTest,
  selectTimeLimit,
  selectStarted,
} from "./soloTypingTestSlice.js";
import Word from "./../word/Word.js"; // Assuming this component exists
import styles from "./TypingTest.module.css";

function SoloTypingTest({ currentTheme, theme }) {
  const dispatch = useDispatch();
  const words = useSelector(selectWords);
  const wordIndex = useSelector(selectWordIndex);
  const finished = useSelector(selectFinished);
  const stats = useSelector(selectStats);
  const timeLimit = useSelector(selectTimeLimit);
  const started = useSelector(selectStarted);

  const inputRef = useRef();
  const [inputVal, setInputVal] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null); // State for visual feedback

  useEffect(() => {
    dispatch(generateWords());
    if (!scrolled) {
      window.scrollTo({ top: 100, behavior: "smooth" });
      setScrolled(true);
    }
  }, [dispatch, scrolled]);

  useEffect(() => {
    if (started && timeLimit && !finished) {
      setTimeLeft(timeLimit);
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            dispatch(finishTest());
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [started, timeLimit, finished, dispatch]);

  useEffect(() => {
    if (!finished && inputRef.current) {
      inputRef.current.focus();
    }
  }, [finished, words]);

  const handleKeyDown = (e) => {
    if (finished || !started) return;
    if (e.key === " " && inputVal) {
      dispatch(classifyWord({ index: wordIndex, input: inputVal.trim() }));
      dispatch(incrementWord());
      setInputVal("");
    }
  };

  const handleChange = (e) => {
    if (finished || !started) return;
    setInputVal(e.target.value);
    dispatch(spellCheck({ input: e.target.value }));
  };

  const handleFirstKeyDown = (e) => {
    if (!words[wordIndex]?.focused || finished || !timeLimit) return;
    dispatch(startTyping());
    handleKeyDown(e);
  };

  const handleInputChange = (e) => {
    if (!words[wordIndex]?.focused || finished || !timeLimit) return;
    dispatch(startTyping());
    handleChange(e);
  };

  const redo = () => {
    if (finished && !window.confirm("Are you sure you want to redo the test?")) {
      return; // Cancel redo if user declines
    }
    dispatch(resetTest());
    dispatch(generateWords());
    setInputVal("");
    setTimeLeft(null);
    setSelectedTime(null); // Reset selected time
    setScrolled(false);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 50);
  };

  const handleTimeSelect = (seconds) => {
    if (!started && !finished) {
      dispatch(setTimeLimit(seconds));
      setTimeLeft(seconds);
      setSelectedTime(seconds); // Set selected time for visual feedback
    }
  };

  // Slice the words array to show only 20 words at a time
  const visibleWords = words.slice(Math.max(0, wordIndex - 10), wordIndex + 10);

  return (
    <div className={styles.keywrapper}>
      <div className={styles.selectcontainer}>
        {!timeLimit && !started && !finished && (
          <div className={styles.waitingMessage} style={{ marginBottom: "20px", padding: "20px 0" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <span>Select a timer to start the test:</span>
              <div className={styles.toolbar}>
                <button
                  className={`${styles.redo} ${currentTheme === "light" ? styles.light : styles.dark} ${
                    selectedTime === 30 ? styles.selected : ""
                  }`}
                  onClick={() => handleTimeSelect(30)}
                  aria-label="Start test with 30 seconds"
                >
                  30 Seconds
                </button>
                <button
                  className={`${styles.redo} ${currentTheme === "light" ? styles.light : styles.dark} ${
                    selectedTime === 60 ? styles.selected : ""
                  }`}
                  onClick={() => handleTimeSelect(60)}
                  aria-label="Start test with 60 seconds"
                >
                  60 Seconds
                </button>
              </div>
            </div>
          </div>
        )}

        {timeLeft !== null && !finished && (
          <div className={styles.countdown} style={{ marginBottom: "20px" }}>
            Time Left: {timeLeft}s
          </div>
        )}

        <div className={styles.wordcontainer}>
          {!finished ? (
            <div className={styles.wordarea}>
              <div className={styles.words}>
                {visibleWords.map((word, index) => (
                  <Word
                    key={wordIndex - 10 + index}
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
            aria-label="Typing input for test"
            ref={inputRef}
            disabled={finished || !timeLimit}
          />
          <span className={styles.toolbar}>
            <button
              className={`${styles.redo} ${currentTheme === "light" ? styles.light : styles.dark}`}
              onClick={redo}
              aria-label="Redo the typing test"
            >
              Redo
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

const mapStateToProps = (state) => ({
  currentTheme: state.themeProvider.current,
  theme: state.themeProvider.theme,
});

export default connect(mapStateToProps)(SoloTypingTest);