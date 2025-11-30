import React from "react";
import "./Banners.css";

function Banners() {
  const banners = [
    {
      id: 1,
      image:
        "https://via.placeholder.com/390x92/4CAF50/ffffff?text=Скидка+20%25",
      title: "Скидка 20% на первый заказ",
    },
  ];

  return (
    <div className="banners-section">
      <div className="main-banner">
        <img
          src={banners[0].image}
          alt={banners[0].title}
          className="banner-image"
        />
      </div>

      <div className="brand-cards-scroll">
        <div className="brand-card">
          <img
            src="https://via.placeholder.com/160x180/E91E63/ffffff?text=Овощи"
            alt="Овощи"
            className="brand-card-image"
          />
        </div>
        <div className="brand-card">
          <img
            src="https://via.placeholder.com/160x180/9C27B0/ffffff?text=Фрукты"
            alt="Фрукты"
            className="brand-card-image"
          />
        </div>
        <div className="brand-card">
          <img
            src="https://via.placeholder.com/160x180/3F51B5/ffffff?text=Молочное"
            alt="Молочное"
            className="brand-card-image"
          />
        </div>
      </div>
    </div>
  );
}

export default Banners;
