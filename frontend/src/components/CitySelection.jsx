import React, { useState } from "react";
import "./CitySelection.css";

function CitySelection({ onCitySelected, currentCity }) {
  const [showCityList] = useState(true);

  const cities = [
    { id: 1, name: "Ташкент", coords: [41.2995, 69.2401] },
    { id: 2, name: "Самарканд", coords: [39.627, 66.975] },
    { id: 3, name: "Бухара", coords: [39.7747, 64.4286] },
    { id: 4, name: "Андижан", coords: [40.7821, 72.3442] },
    { id: 5, name: "Наманган", coords: [40.9983, 71.6726] },
    { id: 6, name: "Фергана", coords: [40.3864, 71.7864] },
    { id: 7, name: "Нукус", coords: [42.4531, 59.6103] },
    { id: 8, name: "Ургенч", coords: [41.5504, 60.6335] },
  ];

  const selectCity = (city) => {
    onCitySelected(city);
  };

  if (showCityList) {
    return (
      <div className="city-modal-overlay">
        <div className="city-modal">
          <div className="city-modal-handle"></div>
          <h2 className="city-modal-title">Выберите город</h2>
          <div className="city-list">
            {cities.map((city) => (
              <button
                key={city.id}
                className="city-item"
                onClick={() => selectCity(city)}
              >
                <span className="city-icon">📍</span>
                <span className="city-name">{city.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default CitySelection;
