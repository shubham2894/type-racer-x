import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaGift } from "react-icons/fa";
import placeholderImage from "../assets/images/placeholder.jpg"; // Import the image
import "./header.css";

const Headers = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Function to fetch user data
  const fetchUser = () => {
    fetch("http://localhost:6005/auth/user", {
      method: "GET",
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch((error) => console.log("Error fetching user:", error));
  };

  // Refetch user when the route changes
  useEffect(() => {
    fetchUser();
  }, [location.pathname]);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const handleSignIn = () => {
    closeModal();
    navigate("/login");
  };

  const handleLogout = () => {
    fetch("http://localhost:6005/auth/logout", {
      method: "GET",
      credentials: "include",
    })
      .then(() => {
        setUser(null);
        closeModal();
        window.location.reload(); // Force a reload to update auth state in Home.js
      })
      .catch((error) => console.log("Error logging out:", error));
  };
  

  const handleLogoClick = () => navigate("/");
  const handleRewardClick = () => navigate("/prize");

  return (
    <div className="header">
      <div className="reward-icon" onClick={handleRewardClick}>
        <FaGift size={30} color="#f39c12" />
        <span>Rewards</span>
      </div>

      <div className="logo-container">
        <div className="logo" onClick={handleLogoClick}>
          TypeRacerX
        </div>
      </div>

      <div className="profile" onClick={openModal}>
        {user ? user.displayName : "Profile"}
      </div>

      {isModalOpen && (
        <div className="modal" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <span className="close" onClick={closeModal}>&times;</span>
            {user ? (
              <>
                <img
                  src={user.image || placeholderImage} // Use placeholder if user.image is missing
                  alt="Profile"
                  className="profile-img"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  onError={(e) => (e.target.src = placeholderImage)} // Fallback to placeholder if image fails
                />
                <h2>{user.displayName}</h2>
                <button className="logout-btn" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <img
                  src={placeholderImage}
                  alt="Guest Profile"
                  className="profile-img"
                />
                <h2>Guest</h2>
                <button className="signin-btn" onClick={handleSignIn}>Sign In</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Headers;
