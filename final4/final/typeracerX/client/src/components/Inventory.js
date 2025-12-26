

import React, { useState, useEffect } from "react";
import "./inventory.css";

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await fetch("http://localhost:6005/inventory", {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setInventory(data.inventory || []);
        setBalance(data.balance || 0);
      } catch (error) {
        console.error("Error fetching inventory:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchInventory();
  }, []);

  const handleUseItem = async (rewardId) => {
    try {
      const response = await fetch("http://localhost:6005/inventory/use", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rewardId }),
      });
      const data = await response.json();
      if (response.ok) {
        setInventory(data.inventory);
        alert(data.message);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error using item:", error);
      alert("Failed to use item");
    }
  };

  const handleRemoveItem = async (rewardId) => {
    try {
      const response = await fetch("http://localhost:6005/inventory/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rewardId }),
      });
      const data = await response.json();
      if (response.ok) {
        setInventory(data.inventory);
        alert(data.message);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error removing item:", error);
      alert("Failed to remove item");
    }
  };

  return (
    <div className="inventory-container">
      <h2>Your Inventory</h2>
      {loading ? (
        <p>Loading inventory...</p>
      ) : error ? (
        <p>Error: {error}. Please ensure you're logged in and try refreshing.</p>
      ) : (
        <>
          <div className="balance">
            Balance: <span>{balance}</span> Coins
          </div>
          {inventory.length === 0 ? (
            <p>Your inventory is empty. Redeem some rewards!</p>
          ) : (
            <div className="inventory-items">
              {inventory.map((item, index) => (
                <div className={`inventory-item ${item.isUsed ? "in-use" : ""}`} key={index}>
                  <img src={item.img} alt={`Reward ${item.rewardId}`} />
                  <div className="item-details">
                    <p>Reward ID: {item.rewardId}</p>
                    <p>Cost: {item.cost} Coins</p>
                    <p>Redeemed: {new Date(item.redeemedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="item-actions">
                    {item.isUsed ? (
                      <button className="remove-btn" onClick={() => handleRemoveItem(item.rewardId)}>
                        Remove
                      </button>
                    ) : (
                      <button className="use-btn" onClick={() => handleUseItem(item.rewardId)}>
                        Use
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Inventory;