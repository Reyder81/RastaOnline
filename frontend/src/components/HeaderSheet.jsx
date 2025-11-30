import React from "react";
import "./HeaderSheet.css";

function HeaderSheet({
  city,
  address,
  onChangeAddress,
  showCityConfirm,
  showAddressPrompt,
  onCityConfirm,
  onCityChange,
  onProfileClick, // НОВОЕ: колбэк для открытия профиля
}) {
  // Режим 1: Подтверждение города
  if (showCityConfirm) {
    return (
      <div className="header-sheet-wrapper">
        <div className="header-sheet-card city-confirm-mode">
          <div className="city-confirm-top">
            <h2 className="city-confirm-question">
              Ваш город {city?.name || "Ташкент"}?
            </h2>
            <button className="profile-btn" onClick={onProfileClick}>
              👤
            </button>
          </div>
          <div className="city-confirm-subtitle">
            Товары и акции зависят от адреса
          </div>
          <div className="city-confirm-buttons">
            <button className="city-btn-yes" onClick={onCityConfirm}>
              Да, верно
            </button>
            <button className="city-btn-no" onClick={onCityChange}>
              Нет, другой
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Режим 2: Предложение выбрать адрес
  if (showAddressPrompt) {
    return (
      <div className="header-sheet-wrapper">
        <div className="header-sheet-card address-prompt-mode">
          <div className="address-prompt-top">
            <h2 className="address-prompt-city">{city?.name || "Ташкент"}</h2>
            <button className="profile-btn" onClick={onProfileClick}>
              👤
            </button>
          </div>
          <div className="address-prompt-text">
            Выберите адрес, и покажем товары и акции, которые точно доступны
          </div>
          <button className="address-select-btn" onClick={onChangeAddress}>
            Выбрать адрес
          </button>
        </div>
      </div>
    );
  }

  // Режим 3: МИНИМИЗИРОВАННАЯ шапка с адресом и профилем
  return (
    <div className="header-sheet-minimized">
      <div className="header-content-minimized">
        <div className="address-display-compact" onClick={onChangeAddress}>
          <span className="address-icon-compact">📍</span>
          <div className="address-text-compact">
            <div className="address-label-compact">Адрес доставки</div>
            <div className="address-value-compact">
              {address && address.street && address.house
                ? `${address.street}, ${address.house}`
                : address?.fullAddress || "Выберите адрес"}
            </div>
          </div>
        </div>

        {/* НОВОЕ: Кнопка профиля вместо времени доставки */}
        <button className="profile-btn-compact" onClick={onProfileClick}>
          <span className="profile-icon">👤</span>
        </button>
      </div>
    </div>
  );
}

export default HeaderSheet;
