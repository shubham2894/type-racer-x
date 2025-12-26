

import React, { useState, useEffect } from "react";
import "./prizePage.css";
import car1 from "../assets/images/car1.png";
import car2 from "../assets/images/car2.png";
import car3 from "../assets/images/car3.png";
import car4 from "../assets/images/car4.png";

const PrizePage = () => {
  const [balance, setBalance] = useState(0);
  const [inventory, setInventory] = useState([]); // Add state for inventory
  const [loading, setLoading] = useState(true);

  const rewardsData = [
    { id: 1, img: car1, cost: 10 },
    { id: 2, img: car2, cost: 10 },
    { id: 3, img: car3, cost: 10 },
    { id: 4, img: car4, cost: 10 },

  ];

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        // Fetch user balance
        const userResponse = await fetch("http://localhost:6005/auth/user", {
          credentials: "include",
        });
        const userData = await userResponse.json();
        if (userResponse.ok) {
          setBalance(userData.balance);
        }

        // Fetch user inventory
        const inventoryResponse = await fetch("http://localhost:6005/inventory", {
          credentials: "include",
        });
        const inventoryData = await inventoryResponse.json();
        if (inventoryResponse.ok) {
          setInventory(inventoryData.inventory || []);
        }
      } catch (error) {
        console.error("Error fetching user data or inventory:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const redeemReward = async (reward) => {
    if (balance >= reward.cost) {
      try {
        const response = await fetch("http://localhost:6005/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ cost: reward.cost, rewardId: reward.id, img: reward.img }),
        });

        const data = await response.json();
        if (response.ok) {
          setBalance(data.newBalance);
          setInventory(data.inventory); // Update inventory with the new data
          alert("Reward redeemed successfully and added to your inventory!");
        } else {
          alert(data.message); // Show "You have already redeemed this reward!" if applicable
        }
      } catch (error) {
        console.error("Error redeeming reward:", error);
      }
    } else {
      alert("Not enough coins!");
    }
  };

  const isRewardRedeemed = (rewardId) => {
    return inventory.some((item) => item.rewardId === rewardId);
  };

  return (
    <div className="container">
      <h2>Redeem Your Reward</h2>
      {loading ? (
        <p>Loading balance...</p>
      ) : (
        <>
          <div className="balance">
            Balance: <span>{balance}</span> Coins
          </div>
          <div className="rewards">
            {rewardsData.map((reward) => (
              <div className="reward" key={reward.id}>
                <img src={reward.img} alt={`Reward ${reward.id}`} />
                <div className="cost">{reward.cost} Coins</div>
                {isRewardRedeemed(reward.id) ? (
                  <div className="redeemed-text">Reward Redeemed</div>
                ) : (
                  <button
                    onClick={() => redeemReward(reward)}
                    disabled={balance < reward.cost}
                  >
                    Redeem
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default PrizePage;