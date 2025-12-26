import React, { useState } from 'react';
import './home.css';

const Home = () => {
  const [activeTab, setActiveTab] = useState('startDuel');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'startDuel':
        return <div className="tab-content">Start Duel Content</div>;
      case 'leaderboard':
        return <div className="tab-content">Leaderboard Content</div>;
      case 'zenMode':
        return <div className="tab-content">Zen Mode Content</div>;
      default:
        return <div className="tab-content">Start Duel Content</div>;
    }
  };

  return (
    <div className="home">
      <div className="tabs">
        <div
          className={`tab ${activeTab === 'startDuel' ? 'active' : ''}`}
          onClick={() => setActiveTab('startDuel')}
        >
          Start Duel
        </div>
        <div
          className={`tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          Leaderboard
        </div>
        <div
          className={`tab ${activeTab === 'zenMode' ? 'active' : ''}`}
          onClick={() => setActiveTab('zenMode')}
        >
          Zen Mode
        </div>
      </div>

      {renderTabContent()}
    </div>
  );
};

export default Home;
