import React, { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Headers from "./components/Headers";
import Home from "./components/Home";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import Error from "./components/Error";
import Signup from "./components/Signup";
import PrizePage from "./components/PrizePage";
import DailyRewardPopup from "./components/DailyRewardPopup";
import Main from "./components/main/Main";
import Leaderboard from "./components/Leaderboard";
import Results from "./components/Results";
import Inventory from "./components/Inventory";
import SoloTypingTest from "./components/typingTest/SoloTypingTest"; // Import SoloTypingTest

function App() {
  const [balance, setBalance] = useState(100);

  return (
    <>
      <Headers />
      <DailyRewardPopup balance={balance} setBalance={setBalance} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/prize" element={<PrizePage />} />
        <Route path="/typing" element={<Main />} />
        <Route path="/solo-typing" element={<SoloTypingTest />} /> {/* Added solo typing route */}
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/results" element={<Results />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="*" element={<Error />} />
      </Routes>
    </>
  );
}

export default App;