import React from "react";
import "./SkeletonGrid.css";

function SkeletonGrid({ count = 6 }) {
  const items = Array.from({ length: count });
  return (
    <div className="skeleton-grid">
      {items.map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton-image" />
          <div className="skeleton-text short" />
          <div className="skeleton-text" />
        </div>
      ))}
    </div>
  );
}

export default SkeletonGrid;
