import React from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { resetTest, selectIsWinner, selectStats } from "./typingTest/typingTestSlice";
import styles from "./Results.module.css";

const Results = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isWinner = useSelector(selectIsWinner);
  const stats = useSelector(selectStats);

  const handleContinue = () => {
    dispatch(resetTest());
    navigate("/", { replace: true });
    
    setTimeout(() => {
      const event = new CustomEvent("switchTab", { detail: "leaderboard" });
      window.dispatchEvent(event);
    }, 100);
  };

  // Fallback stats if not available
  const displayStats = stats || {
    wpm: 0,
    accuracy: 0,
    keystrokes: { correct: 0, incorrect: 0 }
  };

  return (
    <div className={styles.resultsContainer}>
      <h1>{isWinner === null ? "Error" : isWinner ? "You Win! 🎉" : "Better luck next time!"}</h1>
      <p><strong>WPM:</strong> {displayStats.wpm}</p>
      <p><strong>Accuracy:</strong> {displayStats.accuracy}%</p>
      <p>
        <strong>Keystrokes:</strong> {displayStats.keystrokes.correct} Correct | {displayStats.keystrokes.incorrect} Incorrect
      </p>
      <button onClick={handleContinue} className={styles.restartButton}>Continue</button>
    </div>
  );
};

export default Results;