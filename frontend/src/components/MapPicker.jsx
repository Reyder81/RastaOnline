import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { MapPin, Navigation, Check, AlertCircle } from "lucide-react";
import "./MapPicker.css";

// Фикс для иконок Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Компонент для обработки кликов на карте
function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
}

// Компонент для автоматического центрирования карты
function MapCenterUpdater({ center }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);

  return null;
}

function MapPicker({ onConfirm, onCancel, initialLocation = null }) {
  const [position, setPosition] = useState(
    initialLocation || [41.2995, 69.2401]
  ); // Ташкент по умолчанию
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState("Определяем ваше местоположение...");
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [editedAddress, setEditedAddress] = useState("");
  const [geoError, setGeoError] = useState(null);
  const mapRef = useRef(null);

  // Обратное геокодирование (координаты → адрес) через DaData
  const getReverseGeocode = useCallback(async (latitude, longitude) => {
    try {
      console.log(
        "📍 Получаем адрес для координат (DaData):",
        latitude,
        longitude
      );

      // Prefer using backend proxy if configured (hides API key)
      const geocoderUrl = process.env.REACT_APP_GEOCODER_URL || null;

      let response;
      if (geocoderUrl) {
        response = await fetch(geocoderUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: latitude,
            lon: longitude,
            count: 1,
            radius_meters: 100,
          }),
        });
      } else {
        // Fallback: direct call to DaData (kept for backward compatibility)
        response = await fetch(
          "https://suggestions.dadata.ru/suggestions/api/4_1/rs/geolocate/address",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Token ${process.env.REACT_APP_DADATA_KEY || ""}`,
            },
            body: JSON.stringify({
              lat: latitude,
              lon: longitude,
              count: 1,
              radius_meters: 100,
            }),
          }
        );
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log("🔍 Ответ DaData:", data);

      if (data && data.suggestions && data.suggestions.length > 0) {
        const suggestion = data.suggestions[0];
        const addressData = suggestion.data;

        // Формируем адрес: улица, дом
        let formattedAddress = "";

        if (addressData.street_with_type) {
          formattedAddress = addressData.street_with_type;

          if (addressData.house) {
            formattedAddress += ", " + addressData.house;
          }
        } else if (addressData.settlement_with_type) {
          formattedAddress = addressData.settlement_with_type;
        } else if (addressData.city_with_type) {
          formattedAddress = addressData.city_with_type;
        } else {
          formattedAddress = suggestion.value;
        }

        console.log("✅ Адрес получен (DaData):", formattedAddress);
        setAddress(formattedAddress);
      } else {
        console.warn("⚠️ Адрес не найден в ответе DaData");
        setAddress(
          `Координаты: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
        );
      }
    } catch (error) {
      console.error("❌ Ошибка получения адреса (DaData):", error);
      setAddress(`Координаты: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
    }
  }, []);

  // IP-based геолокация (несколько сервисов для надежности)
  const getLocationByIP = useCallback(async () => {
    console.log("🌐 Пробуем геолокацию по IP адресу (несколько сервисов)...");

    // Запускаем несколько сервисов параллельно, используем первый успешный ответ
    const tryIPService = async (url, parseFunc) => {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(3000), // 3 секунды на каждый сервис
        });
        if (!response.ok) return null;
        const data = await response.json();
        return parseFunc(data);
      } catch (error) {
        console.warn(`❌ IP сервис ${url} не сработал:`, error.message);
        return null;
      }
    };

    // Пробуем несколько бесплатных сервисов параллельно
    const services = [
      {
        url: "https://ipapi.co/json/",
        parse: (data) => ({
          lat: data.latitude,
          lon: data.longitude,
          city: data.city,
        }),
      },
      {
        url: "http://ip-api.com/json/",
        parse: (data) => ({ lat: data.lat, lon: data.lon, city: data.city }),
      },
      {
        url: "https://ipwho.is/",
        parse: (data) => ({
          lat: data.latitude,
          lon: data.longitude,
          city: data.city,
        }),
      },
    ];

    try {
      // Promise.race - используем первый успешный ответ
      const results = await Promise.all(
        services.map((s) => tryIPService(s.url, s.parse))
      );

      // Находим первый успешный результат
      const result = results.find((r) => r && r.lat && r.lon);

      if (result) {
        console.log(
          "✅ IP-based геолокация найдена:",
          result.lat,
          result.lon,
          result.city
        );
        setPosition([result.lat, result.lon]);
        setGeoError(null);
        setLoading(false);
        getReverseGeocode(result.lat, result.lon);
        return true;
      }

      console.warn("❌ Все IP-сервисы не вернули координаты");
      return false;
    } catch (error) {
      console.warn(
        "❌ IP-based геолокация полностью не сработала:",
        error.message
      );
      return false;
    }
  }, [getReverseGeocode]);

  // Автоматическое определение локации при загрузке
  useEffect(() => {
    const requestGeolocation = async () => {
      console.log("🚀 Запускаем улучшенную геолокацию...");

      let locationFound = false;

      // Функция для GPS геолокации с несколькими попытками
      const tryGPS = () => {
        return new Promise((resolve) => {
          if (!navigator.geolocation) {
            console.warn("❌ GPS Geolocation не поддерживается");
            resolve(false);
            return;
          }

          let attempts = 0;
          const maxAttempts = 2;

          const attemptGPS = (useHighAccuracy) => {
            attempts++;
            console.log(
              `🔍 GPS попытка ${attempts}: highAccuracy=${useHighAccuracy}`
            );

            const timeout = setTimeout(
              () => {
                console.warn(`⏱️ GPS Timeout попытка ${attempts}`);

                if (attempts < maxAttempts && useHighAccuracy) {
                  // Если первая попытка с высокой точностью не сработала, пробуем с низкой
                  console.log(
                    "🔄 Переключаемся на быструю геолокацию (WiFi/Cell)"
                  );
                  attemptGPS(false);
                } else {
                  resolve(false);
                }
              },
              useHighAccuracy ? 5000 : 3000
            );

            navigator.geolocation.getCurrentPosition(
              (position) => {
                if (locationFound) return;

                clearTimeout(timeout);
                const { latitude, longitude, accuracy } = position.coords;
                console.log(
                  `✅ GPS найден: ${latitude}, ${longitude} (точность: ${Math.round(
                    accuracy
                  )}м)`
                );

                locationFound = true;
                setPosition([latitude, longitude]);
                setLoading(false);
                setGeoError(null);
                getReverseGeocode(latitude, longitude);
                resolve(true);
              },
              (error) => {
                clearTimeout(timeout);
                console.warn(
                  `❌ GPS ошибка попытка ${attempts}:`,
                  error.code,
                  error.message
                );

                if (attempts < maxAttempts && useHighAccuracy) {
                  // Пробуем с низкой точностью
                  attemptGPS(false);
                } else {
                  resolve(false);
                }
              },
              {
                enableHighAccuracy: useHighAccuracy,
                timeout: useHighAccuracy ? 4000 : 2000,
                maximumAge: 0, // Не использовать старый кэш
              }
            );
          };

          // Начинаем с высокой точности
          attemptGPS(true);
        });
      };

      // Запускаем GPS (приоритет) и IP параллельно
      const gpsPromise = tryGPS();

      // IP запускаем с задержкой - даем GPS шанс
      const ipPromise = new Promise((resolve) => {
        setTimeout(async () => {
          if (!locationFound) {
            const result = await getLocationByIP();
            resolve(result);
          } else {
            resolve(false);
          }
        }, 2000); // Даем GPS 2 секунды преимущества
      });

      // Ждем хотя бы один успешный результат
      Promise.race([gpsPromise, ipPromise]).then((firstSuccess) => {
        if (firstSuccess) {
          console.log("✅ Геолокация успешна!");
        } else {
          // Если оба failed, ждем их обоих и пробуем еще раз
          Promise.all([gpsPromise, ipPromise]).then(
            ([gpsSuccess, ipSuccess]) => {
              if (!gpsSuccess && !ipSuccess && !locationFound) {
                console.warn("❌ Все способы не сработали, используем Ташкент");
                setGeoError("Не удалось определить локацию");
                setLoading(false);
                setPosition([41.2995, 69.2401]);
                setAddress("Ташкент (по умолчанию)");
              }
            }
          );
        }
      });
    };

    requestGeolocation();
  }, [getLocationByIP, getReverseGeocode]);

  // Обработка клика на карте
  const handleMapClick = (latlng) => {
    console.log("🖱️ Клик на карте:", latlng.lat, latlng.lng);
    setPosition([latlng.lat, latlng.lng]);
    setAddress("Определяем адрес...");
    getReverseGeocode(latlng.lat, latlng.lng);
  };

  // Кнопка "Найти мою локацию"
  const handleLocateMe = () => {
    console.log("📍 User нажал 'Найти мою локацию'");
    setLoading(true);
    setAddress("Определяем ваше местоположение...");
    setGeoError(null);

    const attemptGeolocation = async () => {
      let locationFound = false;

      // GPS попытка с ВЫСОКОЙ точностью
      const gpsPromise = new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(false);
          return;
        }

        console.log("🎯 Запрос GPS с высокой точностью...");

        const timeout = setTimeout(() => {
          console.warn("⏱️ GPS Timeout (6 сек)");
          resolve(false);
        }, 6000); // Даем больше времени для точного GPS

        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (locationFound) return;

            clearTimeout(timeout);
            const { latitude, longitude, accuracy } = position.coords;
            console.log(
              `✅ GPS найден: ${latitude}, ${longitude} (точность: ${Math.round(
                accuracy
              )}м)`
            );

            locationFound = true;
            setPosition([latitude, longitude]);
            setLoading(false);
            setGeoError(null);
            getReverseGeocode(latitude, longitude);
            resolve(true);
          },
          (error) => {
            clearTimeout(timeout);
            console.warn("❌ GPS ошибка:", error.message);
            resolve(false);
          },
          {
            enableHighAccuracy: true, // ВЫСОКАЯ точность для ручного запроса
            timeout: 5000,
            maximumAge: 0, // Свежие данные
          }
        );
      });

      // IP геолокация как запасной вариант
      const ipPromise = getLocationByIP();

      // Используем первый успешный ответ
      const firstSuccess = await Promise.race([gpsPromise, ipPromise]);

      if (!firstSuccess) {
        // Если оба провалились, ждем их завершения
        const [gpsSuccess, ipSuccess] = await Promise.all([
          gpsPromise,
          ipPromise,
        ]);

        if (!gpsSuccess && !ipSuccess && !locationFound) {
          setGeoError(
            "Не удалось определить локацию. Попробуйте выбрать на карте вручную."
          );
          setLoading(false);
        }
      }
    };

    attemptGeolocation();
  };

  // Подтверждение выбранной локации
  const handleConfirm = () => {
    console.log("✅ Подтверждена локация:", position, address);
    onConfirm({
      coordinates: position,
      address: address,
    });
  };

  const startEditAddress = () => {
    setEditedAddress(address || "");
    setIsEditingAddress(true);
  };

  const saveEditedAddress = () => {
    if (editedAddress && editedAddress.trim().length > 0) {
      setAddress(editedAddress.trim());
    }
    setIsEditingAddress(false);
  };

  const cancelEditAddress = () => {
    setEditedAddress("");
    setIsEditingAddress(false);
  };

  return (
    <div className="map-picker-overlay">
      <div className="map-picker-container">
        {/* Карта */}
        <div className="map-wrapper">
          {loading && (
            <div className="map-loading">
              <div className="spinner"></div>
              <p>Загружаем карту...</p>
            </div>
          )}

          <MapContainer
            center={position}
            zoom={13}
            style={{ width: "100%", height: "100%" }}
            ref={mapRef}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />
            <MapClickHandler onMapClick={handleMapClick} />
            <MapCenterUpdater center={position} />
            <Marker position={position}>
              <Popup>
                <div style={{ textAlign: "center" }}>
                  <strong>📍 Вы здесь</strong>
                  <br />
                  {address}
                </div>
              </Popup>
            </Marker>
          </MapContainer>

          {/* Центральный маркер */}
          <div className="map-center-marker">
            <MapPin size={32} color="#ff3b30" fill="#ff3b30" />
          </div>
        </div>

        {/* Нижняя панель */}
        <div className="map-bottom-panel">
          {/* Ошибка геолокации */}
          {geoError && (
            <div className="geo-error">
              <AlertCircle size={16} />
              <span>{geoError}</span>
            </div>
          )}

          {/* Отображение адреса */}
          <div className="address-info">
            {!isEditingAddress ? (
              <div className="address-preview" onClick={startEditAddress}>
                <p className="address-text">{address}</p>
                <button
                  className="edit-address-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    startEditAddress();
                  }}
                >
                  Редактировать
                </button>
              </div>
            ) : (
              <div className="address-edit">
                <input
                  type="text"
                  className="address-edit-input"
                  value={editedAddress}
                  onChange={(e) => setEditedAddress(e.target.value)}
                />
                <div className="address-edit-actions">
                  <button
                    className="btn-cancel small"
                    onClick={cancelEditAddress}
                  >
                    Отмена
                  </button>
                  <button
                    className="btn-confirm small"
                    onClick={saveEditedAddress}
                  >
                    Сохранить
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Кнопки */}
          <div className="map-buttons">
            <button
              className="btn-locate"
              onClick={handleLocateMe}
              disabled={loading}
            >
              <Navigation size={18} />
              Найти мою локацию
            </button>
            <button
              className="btn-confirm"
              onClick={handleConfirm}
              disabled={loading}
            >
              <Check size={18} />
              Подтвердить
            </button>
          </div>

          {/* Кнопка отмены */}
          <button className="btn-cancel" onClick={onCancel} disabled={loading}>
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
}

export default MapPicker;
