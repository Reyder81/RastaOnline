import React from "react";
import "./AddressPrompt.css";

function AddressPrompt({ city, onSelectAddress, onSkip }) {
  return (
    <div className="address-prompt-overlay">
      <div className="address-prompt-modal">
        <div className="address-prompt-handle"></div>

        <div className="address-prompt-content">
          <div className="address-prompt-icon">📍</div>

          <h2 className="address-prompt-title">Выберите адрес</h2>

          <p className="address-prompt-text">
            в городе <strong>{city?.name}</strong>
          </p>

          <div className="address-prompt-buttons">
            <button className="btn-prompt primary" onClick={onSelectAddress}>
              Выбрать адрес
            </button>
            <button className="btn-prompt secondary" onClick={onSkip}>
              Позже
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddressPrompt;
