import React from "react";
import { MapPin } from "lucide-react";
import "./CityConfirm.css";

function CityConfirm({ city, onConfirm, onChangeCity }) {
  if (!city) return null;

  return (
    <div className="city-confirm-overlay">
      <div className="city-confirm-modal">
        <div className="city-confirm-handle"></div>

        <div className="city-confirm-content">
          <div className="city-confirm-icon">
            <MapPin size={40} color="#ff2d55" fill="#ff2d55" />
          </div>
          
          <h2 className="city-confirm-title">Ваш город {city.name}?</h2>
          <p className="city-confirm-subtitle">Это поможет нам точнее определить доставку</p>

          <div className="city-confirm-buttons">
            <button className="btn-confirm yes" onClick={onConfirm}>
              Да, верно
            </button>
            <button className="btn-confirm no" onClick={onChangeCity}>
              Нет, другой
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CityConfirm;
