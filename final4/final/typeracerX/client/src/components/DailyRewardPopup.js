import React, { useState, useEffect } from "react";
import "./dailyRewardPopup.css";

const DailyRewardPopup = ({ balance, setBalance }) => {
  const [showPopup, setShowPopup] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkDailyReward = async () => {
      try {
        const response = await fetch("http://localhost:6005/auth/user", {
          credentials: "include",
        });

        const data = await response.json();

        if (response.ok) {
          const lastDailyReward = new Date(data.user.lastDailyReward);
          const now = new Date();

          // Show popup if no reward claimed yet or 24 hours have passed
          if (!lastDailyReward || now - lastDailyReward >= 24 * 60 * 60 * 1000) {
            setShowPopup(true);
          }
        }
      } catch (error) {
        console.error("Error checking daily reward:", error);
      } finally {
        setLoading(false);
      }
    };

    checkDailyReward();
  }, []);

  const claimReward = async () => {
    try {
      const response = await fetch("http://localhost:6005/auth/daily-reward", {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();
      if (response.ok) {
        setBalance(data.newBalance);
        alert("You have claimed your daily reward of 10 coins!");
        setShowPopup(false);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error claiming daily reward:", error);
    }
  };

  if (loading) return null;

  return (
    <>
      {showPopup && (
        <div className="daily-reward-popup">
          <div className="popup-content">
            <h2>🎉 Daily Reward</h2>
            <p>Claim your daily reward of 10 coins!</p>
            <button onClick={claimReward}>Claim Reward</button>
          </div>
        </div>
      )}
    </>
  );
};

export default DailyRewardPopup;
