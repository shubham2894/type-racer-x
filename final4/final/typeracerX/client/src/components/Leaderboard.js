import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Leaderboard.css";

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch leaderboard data
    const fetchLeaderboard = async () => {
      try {
        const response = await axios.get("http://localhost:6005/api/leaderboard", {
          withCredentials: true,
        });
        console.log("Leaderboard response:", response.data); // Debug log
        setLeaderboard(Array.isArray(response.data) ? response.data : response.data.data || []);
        setError(null);
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
        setError("Failed to load leaderboard. Please try again later.");
      }
    };

    // Fetch logged-in user
    const fetchUser = async () => {
      try {
        const response = await axios.get("http://localhost:6005/auth/user", {
          withCredentials: true,
        });
        console.log("User response:", response.data); // Debug log
        setUser(response.data.user);
      } catch (error) {
        console.error("Error fetching user:", error);
        setUser(null); // User might not be logged in
      }
    };

    fetchLeaderboard();
    fetchUser();
  }, []);

  return (
    <div className="leaderboard-container">
      <h2>Leaderboard</h2>
      {error && <p className="error">{error}</p>}
      {user ? (
        <div className="current-user">
          <h3>Your Stats</h3>
          <p><strong>Name:</strong> {user.displayName || "Unknown"}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Balance:</strong> {user.balance} coins</p>
        </div>
      ) : (
        <p className="login-prompt">Please log in to see your stats.</p>
      )}
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody>
          {leaderboard.length > 0 ? (
            leaderboard.map((player, index) => (
              <tr
                key={player._id}
                className={user && player._id === user._id ? "highlight" : ""}
              >
                <td>{index + 1}</td>
                <td>{player.displayName || "Unknown"}</td>
                <td>{player.balance} coins</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="3">No leaderboard data available</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;