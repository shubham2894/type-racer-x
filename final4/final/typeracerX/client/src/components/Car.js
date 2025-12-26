import React from "react";
import styles from "./Car.module.css";

const Car = ({ position, lane, image }) => {
  const laneOffset = lane === 1 ? "30px" : "90px"; // Different lanes

  return (
    <div
      className={styles.car}
      style={{
        left: `${position}px`,
        bottom: laneOffset,
      }}
    >
      {image ? (
        <img src={image} alt="Player Car" className={styles.carImage} />
      ) : (
        "🚗"
      )}
    </div>
  );
};

export default Car;