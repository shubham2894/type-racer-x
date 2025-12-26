import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import Main from "../components/main/Main";  // Typing Test
import Leaderboard from "../components/Leaderboard";
import Results from "../components/Results"; // Results page
import Inventory from "../components/Inventory"; // Import the Inventory component
import SoloTypingTest from "./typingTest/SoloTypingTest"; // Import SoloTypingTest
import "./home.css";

const Home = () => {
  const [activeTab, setActiveTab] = useState("startDuel");
  const [user, setUser] = useState(null); // Track authenticated user
  const finished = useSelector((state) => state.typingTest.finished); // Check if test is finished
  const stats = useSelector((state) => state.typingTest.stats); // Get test results
  const raceStarted = useSelector((state) => state.typingTest.raceStarted); // Race started status
  const countdownActive = useSelector((state) => state.typingTest.countdownActive); // Countdown active status

  // Fetch authenticated user data
  useEffect(() => {
    fetch("http://localhost:6005/auth/user", {
      method: "GET",
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user); // Set user if authenticated
        } else {
          setUser(null); // Set null if not authenticated
        }
      })
      .catch((error) => console.log("Error fetching user:", error));
  }, []);

  // Redirect to results tab when test finishes
  useEffect(() => {
    if (finished) {
      setActiveTab("results");
    }
  }, [finished]);

  useEffect(() => {
    const handleTabSwitch = (event) => {
      setActiveTab(event.detail); // Switch to specified tab
    };
  
    window.addEventListener("switchTab", handleTabSwitch);
    return () => window.removeEventListener("switchTab", handleTabSwitch);
  }, []);

  const handleTabClick = (tab) => {
    if ((raceStarted || countdownActive) && activeTab === "zenMode") {
      alert("You cannot switch tabs during the countdown or an active test! Please wait until the race starts or ends.");
      return;
    }
    setActiveTab(tab);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "startDuel":
        return (
          <div className="tab-content">
            <SoloTypingTest /> {/* Just add SoloTypingTest here */}
          </div>
        );
      case "leaderboard":
        return <Leaderboard />;
      case "zenMode":
        // Check if user is authenticated before rendering Zen Mode
        return user ? (
          <Main />
        ) : (
          <div className="tab-content">
            <p>Please <a href="/login">login</a> or <a href="/signup">signup</a> to play Zen Mode.</p>
          </div>
        );
      case "inventory": // Add inventory case
        return user ? (
          <Inventory />
        ) : (
          <div className="tab-content">
            <p>Please <a href="/login">login</a> or <a href="/signup">signup</a> to view your inventory.</p>
          </div>
        );
      case "results":
        return <Results stats={stats} onRestart={() => setActiveTab("zenMode")} />;
      default:
        return <div className="tab-content">Start Duel Content</div>;
    }
  };

  return (
    <div className="home">
      <div className="tabs">
        <div
          className={`tab ${activeTab === "startDuel" ? "active" : ""}`}
          onClick={() => handleTabClick("startDuel")}
        >
          Zen Mode
        </div>
        <div
          className={`tab ${activeTab === "leaderboard" ? "active" : ""}`}
          onClick={() => handleTabClick("leaderboard")}
        >
          Leaderboard
        </div>
        <div
          className={`tab ${activeTab === "zenMode" ? "active" : ""}`}
          onClick={() => handleTabClick("zenMode")}
        >
          Start Duel
        </div>
        <div
          className={`tab ${activeTab === "inventory" ? "active" : ""}`}
          onClick={() => handleTabClick("inventory")}
        >
          Inventory
        </div>
      </div>

      {renderTabContent()}
    </div>
  );
};

export default Home;