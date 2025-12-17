import React, { useState, useEffect } from "react";
import { MapPin, Navigation, Check, X } from "lucide-react";
import "./LocationPicker.css";

function LocationPicker({ onConfirm, onCancel }) {
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Получаем адрес по координатам - пробуем несколько сервисов
  const getAddressFromCoords = async (lat, lon) => {
    try {
      console.log("🔍 Получаем адрес для:", lat, lon);

      // Пробуем Nominatim (OpenStreetMap)
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=ru`,
          {
            headers: {
              "User-Agent": "RastaOnline-MiniApp/1.0",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();

          if (data && data.address) {
            const addr = data.address;
            let fullAddress = "";

            // Формируем адрес
            if (addr.road && addr.house_number) {
              fullAddress = `${addr.road}, ${addr.house_number}`;
            } else if (addr.road) {
              fullAddress = addr.road;
            } else if (data.display_name) {
              // Берем первые части адреса
              const parts = data.display_name.split(",");
              fullAddress = parts.slice(0, 3).join(",").trim();
            }

            if (fullAddress) {
              console.log("✅ Адрес найден (Nominatim):", fullAddress);
              return fullAddress;
            }
          }
        }
      } catch (err) {
        console.warn("⚠️ Nominatim недоступен:", err);
      }

      // Fallback: просто показываем координаты
      const coordsAddress = `Координаты: ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
      console.log("📍 Показываем координаты:", coordsAddress);
      return coordsAddress;
    } catch (err) {
      console.error("❌ Ошибка геокодирования:", err);
      return `Координаты: ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
  };

  // Получаем геолокацию
  const handleGetLocation = async () => {
    setLoading(true);
    setError(null);

    // Используем HTML5 Geolocation API
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          console.log("📍 Координаты получены:", latitude, longitude);
          setLocation({ lat: latitude, lon: longitude });

          const addr = await getAddressFromCoords(latitude, longitude);
          setAddress(addr);
          setLoading(false);
        },
        (err) => {
          console.error("❌ Ошибка геолокации:", err);
          setError(
            "Не удалось определить местоположение. Разрешите доступ к геолокации в настройках браузера."
          );
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } else {
      setError("Геолокация не поддерживается вашим устройством");
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (location && address) {
      // Формируем полный адрес с номером дома
      const fullAddress = houseNumber ? `${address}, ${houseNumber}` : address;

      onConfirm({
        address: fullAddress,
        coordinates: [location.lat, location.lon],
      });
    }
  };

  useEffect(() => {
    handleGetLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="location-picker-overlay">
      <div className="location-picker-modal">
        <div className="location-picker-header">
          <button className="close-btn" onClick={onCancel}>
            <X size={24} />
          </button>
          <h2>Ваше местоположение</h2>
        </div>

        <div className="location-picker-content">
          {loading && (
            <div className="loading-state">
              <Navigation className="spin" size={48} />
              <p>Определяем ваше местоположение...</p>
            </div>
          )}

          {error && (
            <div className="error-state">
              <p className="error-text">{error}</p>
              <button className="retry-btn" onClick={handleGetLocation}>
                <Navigation size={20} />
                Попробовать снова
              </button>
            </div>
          )}

          {!loading && !error && location && (
            <div className="location-result">
              <div className="map-preview">
                <iframe
                  width="100%"
                  height="300"
                  frameBorder="0"
                  src={`https://yandex.ru/map-widget/v1/?ll=${location.lon},${location.lat}&z=16&pt=${location.lon},${location.lat},pm2rdm`}
                  title="Карта"
                />
              </div>

              <div className="address-info">
                <MapPin size={20} />
                <div style={{ flex: 1 }}>
                  <p className="address-label">Улица</p>
                  <input
                    type="text"
                    className="address-input"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Название улицы"
                  />

                  <p className="address-label" style={{ marginTop: "12px" }}>
                    Номер дома
                  </p>
                  <input
                    type="text"
                    className="house-input"
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    placeholder="Введите номер дома"
                  />

                  <p className="coordinates-text" style={{ marginTop: "8px" }}>
                    📍 {location.lat.toFixed(6)}, {location.lon.toFixed(6)}
                  </p>
                </div>
              </div>

              <div className="action-buttons">
                <button className="cancel-btn" onClick={onCancel}>
                  Отмена
                </button>
                <button className="confirm-btn" onClick={handleConfirm}>
                  <Check size={20} />
                  Подтвердить адрес
                </button>
              </div>
            </div>
          )}

          {!loading && !error && !location && (
            <div className="initial-state">
              <MapPin size={64} color="#ccc" />
              <p>Нажмите кнопку ниже, чтобы поделиться вашим местоположением</p>
              <button className="get-location-btn" onClick={handleGetLocation}>
                <Navigation size={20} />
                Найти мою локацию
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LocationPicker;
