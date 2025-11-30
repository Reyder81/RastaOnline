import React from "react";
import "./Header.css";

function Header({ searchQuery, onSearchChange, cartItemsCount, onCartClick }) {
  return (
    <div className="header">
      <div className="header-top">
        <h1 className="header-title">GlobalFood</h1>
        <button className="cart-btn" onClick={onCartClick}>
          🛒
          {cartItemsCount > 0 && (
            <span className="cart-badge">{cartItemsCount}</span>
          )}
        </button>
      </div>

      <div className="search-container">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="Искать товары..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button className="clear-btn" onClick={() => onSearchChange("")}>
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

export default Header;
