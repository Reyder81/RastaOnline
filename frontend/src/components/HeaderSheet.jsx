import React from "react";
import { MapPin } from "lucide-react";
import "./HeaderSheet.css";

function HeaderSheet({
  city,
  address,
  onChangeAddress,
  showCityConfirm,
  showAddressPrompt,
  onCityConfirm,
  onCityChange,
  onProfileClick,
}) {
  // ✅ РЕЖИМ 1: Подтверждение города (МОДАЛЬНОЕ ОКНО)
  if (showCityConfirm) {
    return (
      <div className="city-confirm-overlay">
        <div className="city-confirm-modal">
          <div className="city-confirm-handle"></div>

          <div className="city-confirm-content">
            <div className="city-confirm-icon">
              <MapPin size={40} color="#ff2d55" fill="#ff2d55" />
            </div>
            
            <h2 className="city-confirm-title">Ваш город {city?.name || "Ташкент"}?</h2>
            <p className="city-confirm-subtitle">Товары и акции зависят от адреса</p>

            <div className="city-confirm-buttons">
              <button className="btn-confirm yes" onClick={onCityConfirm}>
                Да, верно
              </button>
              <button className="btn-confirm no" onClick={onCityChange}>
                Нет, другой
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ✅ РЕЖИМ 2: Предложение выбрать адрес (КОМПАКТНАЯ ШАПКА)
  if (showAddressPrompt) {
    return (
      <div className="header-sheet-minimized">
        <div className="header-content-minimized">
          <div className="city-and-prompt">
            <div className="city-info">
              <span className="city-icon">🟢</span>
              <h3 className="city-name">{city?.name || "Ташкент"}</h3>
            </div>
            <button className="btn-select-address" onClick={onChangeAddress}>
              Выбрать адрес
            </button>
          </div>
          <button className="profile-btn-compact" onClick={onProfileClick}>
            👤
          </button>
        </div>
      </div>
    );
  }

  // ✅ РЕЖИМ 3: МИНИМИЗИРОВАННАЯ шапка с адресом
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

        <button className="profile-btn-compact" onClick={onProfileClick}>
          <span className="profile-icon">👤</span>
        </button>
      </div>
    </div>
  );
}

export default HeaderSheet;
