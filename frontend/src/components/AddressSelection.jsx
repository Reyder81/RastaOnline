import React, { useState, useEffect, useRef, useCallback } from "react";
import "./AddressSelection.css";

const cities = [
  { name: "Ташкент", coords: [41.2995, 69.2401] },
  { name: "Самарканд", coords: [39.627, 66.975] },
  { name: "Бухара", coords: [39.7747, 64.4286] },
  { name: "Андижан", coords: [40.7821, 72.3442] },
  { name: "Наманган", coords: [40.9983, 71.6726] },
  { name: "Фергана", coords: [40.3864, 71.7864] },
  { name: "Нукус", coords: [42.4531, 59.6103] },
  { name: "Карши", coords: [38.8606, 65.7975] },
  { name: "Термез", coords: [37.2242, 67.2783] },
  { name: "Ургенч", coords: [41.5506, 60.6336] },
];

const AddressSelection = ({ onAddressSelected }) => {
  const [selectedCity, setSelectedCity] = useState("Ташкент");
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [showCityList, setShowCityList] = useState(false);
  const [searchAddress, setSearchAddress] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [mapReady, setMapReady] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const [currentStreet, setCurrentStreet] = useState("");
  const [currentHouse, setCurrentHouse] = useState("");
  const [currentDistrict, setCurrentDistrict] = useState("");
  const [apartment, setApartment] = useState("");
  const [entrance, setEntrance] = useState("");
  const [floor, setFloor] = useState("");
  const [comment, setComment] = useState("");
  const [showDetails, setShowDetails] = useState(false);

  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const placemarkRef = useRef(null);

  const updateLocation = useCallback(
    (coords) => {
      console.log("🌐 Определяем адрес для:", coords);

      setSelectedLocation({
        lat: coords[0],
        lng: coords[1],
      });

      if (placemarkRef.current) {
        placemarkRef.current.properties.set(
          "hintContent",
          "Определяем адрес..."
        );
      }

      if (!window.ymaps) {
        console.error("❌ ymaps недоступен");
        return;
      }

      window.ymaps
        .geocode(coords, {
          kind: "house",
          results: 5,
        })
        .then((res) => {
          if (!res || !res.geoObjects) {
            console.error("❌ Некорректный ответ от ymaps.geocode:", res);
            setSearchAddress("Не удалось определить адрес");
            return;
          }

          const firstGeoObject = res.geoObjects.get(0);

          if (!firstGeoObject) {
            console.warn("⚠️ Нет результатов геокодирования");
            setSearchAddress("Переместите метку на адрес");
            setCurrentStreet("");
            setCurrentHouse("");
            setCurrentDistrict("");
            return;
          }

          try {
            const addressLine = firstGeoObject.getAddressLine();
            const thoroughfare = firstGeoObject.getThoroughfare();
            const premise = firstGeoObject.getPremise();
            const localities = firstGeoObject.getLocalities();

            console.log("📍 Яндекс вернул:");
            console.log("  AddressLine:", addressLine);
            console.log("  Thoroughfare:", thoroughfare);
            console.log("  Premise:", premise);
            console.log("  Localities:", localities);

            const metaData = firstGeoObject.properties.get("metaDataProperty");
            const components =
              metaData?.GeocoderMetaData?.Address?.Components || [];

            let street = "";
            let house = "";
            let district = "";

            components.forEach((comp) => {
              console.log(`  Component: ${comp.kind} = ${comp.name}`);

              if (comp.kind === "district" || comp.kind === "area") {
                district = comp.name;
              }
              if (comp.kind === "street") {
                street = comp.name;
              }
              if (comp.kind === "house") {
                house = comp.name;
              }
            });

            if (!street && thoroughfare) {
              street = thoroughfare;
            }
            if (!house && premise) {
              house = premise;
            }
            if (!district && localities.length > 0) {
              district = localities[0];
            }

            if (!street && !house && addressLine) {
              console.log("🔍 Агрессивный парсинг полного адреса...");

              const allParts = addressLine.split(/[,،]/g).map((s) => s.trim());
              console.log("📍 Все части:", allParts);

              const cleanParts = allParts.filter((p) => {
                const lower = p.toLowerCase();
                return (
                  !lower.includes("узбекистан") &&
                  !lower.includes("республика") &&
                  p !== selectedCity &&
                  p.length > 0
                );
              });

              console.log("📍 Очищенные части:", cleanParts);

              if (cleanParts.length > 0) {
                street = cleanParts[0];
                setCurrentStreet(cleanParts[0]);

                if (cleanParts.length > 1 && /\d/.test(cleanParts[1])) {
                  house = cleanParts[1];
                  setCurrentHouse(cleanParts[1]);
                }

                console.log(
                  "✅ Извлечено агрессивно - улица:",
                  street,
                  "дом:",
                  house
                );
              }
            }

            console.log("✅ Извлечено:");
            console.log("  Район:", district);
            console.log("  Улица:", street);
            console.log("  Дом:", house);

            setCurrentDistrict(district);
            setCurrentStreet(street);
            setCurrentHouse(house);

            let displayAddress = "";

            if (street) {
              displayAddress = street;
              if (house) {
                displayAddress += ", " + house;
              }
            } else if (addressLine) {
              const parts = addressLine.split(",").map((s) => s.trim());

              const relevantParts = parts.filter((p) => {
                const lower = p.toLowerCase();
                return (
                  p !== "Узбекистан" &&
                  p !== "Республика Узбекистан" &&
                  p !== selectedCity &&
                  !lower.includes("узбекистан") &&
                  !lower.includes("республика") &&
                  p.length > 1
                );
              });

              if (relevantParts.length > 0) {
                displayAddress = relevantParts.slice(0, 2).join(", ");

                if (relevantParts[0]) {
                  setCurrentStreet(relevantParts[0]);
                }
                if (relevantParts[1] && /\d/.test(relevantParts[1])) {
                  setCurrentHouse(relevantParts[1]);
                }
              }
            } else if (district && district !== selectedCity) {
              displayAddress = district;
            }

            if (!displayAddress || displayAddress.length < 3) {
              displayAddress = "Переместите метку точнее";
            }

            console.log("✅ Финальный адрес для отображения:", displayAddress);
            setSearchAddress(displayAddress);

            if (placemarkRef.current) {
              placemarkRef.current.properties.set(
                "hintContent",
                displayAddress
              );
            }

            if (street || house || district) {
              setShowDetails(true);
            }
          } catch (error) {
            console.error("❌ Ошибка обработки:", error);
            setSearchAddress("Ошибка определения адреса");
          }
        })
        .catch((error) => {
          console.error("❌ Ошибка ymaps.geocode:", error);
          setSearchAddress("Ошибка определения адреса");
        });
    },
    [selectedCity]
  );

  const initMap = useCallback(() => {
    const cityData = cities.find((c) => c.name === selectedCity);
    const center = cityData ? cityData.coords : [41.2995, 69.2401];

    mapInstanceRef.current = new window.ymaps.Map(mapRef.current, {
      center: center,
      zoom: 16,
      controls: ["zoomControl"],
    });

    placemarkRef.current = new window.ymaps.Placemark(
      center,
      {
        balloonContent: "Перемещайте маркер для выбора адреса",
        hintContent: "Нажмите на карту",
      },
      {
        preset: "islands#redCircleDotIcon",
        draggable: true,
        iconColor: "#FF2D55",
      }
    );

    mapInstanceRef.current.geoObjects.add(placemarkRef.current);

    placemarkRef.current.events.add("dragend", function () {
      const coords = placemarkRef.current.geometry.getCoordinates();
      updateLocation(coords);
    });

    mapInstanceRef.current.events.add("click", function (e) {
      const coords = e.get("coords");
      placemarkRef.current.geometry.setCoordinates(coords);
      updateLocation(coords);
    });

    updateLocation(center);
  }, [selectedCity, updateLocation]);

  useEffect(() => {
    const saved = localStorage.getItem("savedAddresses");
    if (saved) {
      try {
        setSavedAddresses(JSON.parse(saved));
      } catch (e) {
        console.error("Ошибка загрузки адресов:", e);
      }
    }

    if (window.ymaps) {
      window.ymaps.ready(() => {
        setMapReady(true);
      });
    }
  }, []);

  useEffect(() => {
    if (mapReady && mapRef.current && !mapInstanceRef.current) {
      initMap();
    }
  }, [mapReady, initMap]);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Геолокация не поддерживается");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.latitude, position.coords.longitude];

        if (mapInstanceRef.current && placemarkRef.current) {
          mapInstanceRef.current.setCenter(coords, 17, { duration: 300 });
          placemarkRef.current.geometry.setCoordinates(coords);
          updateLocation(coords);
        }
      },
      (error) => {
        console.error("❌ Ошибка геолокации:", error);
        alert("Не удалось определить местоположение");
      }
    );
  };

  const handleAddressSearch = (value) => {
    setSearchAddress(value);

    if (value.length > 3 && window.ymaps) {
      window.ymaps
        .suggest(selectedCity + ", " + value)
        .then((items) => {
          setSuggestions(items);
        })
        .catch((error) => {
          setSuggestions([]);
        });
    } else {
      setSuggestions([]);
    }
  };

  const selectSuggestion = (suggestion) => {
    window.ymaps
      .geocode(suggestion.value, { results: 1 })
      .then((res) => {
        const firstGeoObject = res.geoObjects.get(0);

        if (firstGeoObject) {
          const coords = firstGeoObject.geometry.getCoordinates();

          if (mapInstanceRef.current && placemarkRef.current) {
            mapInstanceRef.current.setCenter(coords, 17);
            placemarkRef.current.geometry.setCoordinates(coords);
            updateLocation(coords);
          }

          setSuggestions([]);
        }
      })
      .catch((error) => {
        console.error("❌ Ошибка выбора подсказки:", error);
      });
  };

  const confirmAddress = () => {
    if (
      !searchAddress ||
      searchAddress === "Переместите метку на адрес" ||
      searchAddress === "Переместите метку точнее"
    ) {
      alert("Пожалуйста, выберите адрес на карте");
      return;
    }

    const address = {
      city: selectedCity,
      district: currentDistrict || "",
      street: currentStreet || searchAddress.split(",")[0]?.trim() || "",
      house: currentHouse || "",
      apartment: apartment || "",
      entrance: entrance || "",
      floor: floor || "",
      comment: comment || "",
      latitude: selectedLocation?.lat,
      longitude: selectedLocation?.lng,
      fullAddress: `${selectedCity}, ${searchAddress}`,
    };

    const newSavedAddresses = [
      address,
      ...savedAddresses.filter((a) => a.fullAddress !== address.fullAddress),
    ].slice(0, 5);

    setSavedAddresses(newSavedAddresses);
    localStorage.setItem("savedAddresses", JSON.stringify(newSavedAddresses));

    onAddressSelected(address);
  };

  const selectCity = (cityName) => {
    setSelectedCity(cityName);
    setShowCityList(false);

    const cityData = cities.find((c) => c.name === cityName);
    if (cityData && mapInstanceRef.current) {
      mapInstanceRef.current.setCenter(cityData.coords, 12, { duration: 500 });

      if (placemarkRef.current) {
        placemarkRef.current.geometry.setCoordinates(cityData.coords);
        updateLocation(cityData.coords);
      }
    }
  };

  if (showCityList) {
    return (
      <div className="address-flow">
        <div className="flow-header">
          <button className="back-btn" onClick={() => setShowCityList(false)}>
            ←
          </button>
          <h2 className="flow-title">Выбрать город</h2>
        </div>

        <div className="city-list">
          {cities.map((city) => (
            <div
              key={city.name}
              className="city-item"
              onClick={() => selectCity(city.name)}
            >
              {city.name}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="address-flow map-screen">
      <div className="map-geolocation-wrapper">
        <button className="map-location-btn" onClick={getCurrentLocation}>
          ⊕
        </button>
      </div>

      <div className="map-wrapper">
        {!mapReady && (
          <div className="map-loading">
            <div className="spinner"></div>
          </div>
        )}
        <div ref={mapRef} className="map-canvas"></div>
      </div>

      <div className="map-bottom-panel">
        <div className="address-input-panel">
          <div className="address-input-wrapper">
            <input
              type="text"
              className="address-input"
              placeholder="Улица и дом"
              value={searchAddress}
              onChange={(e) => handleAddressSearch(e.target.value)}
            />
            {searchAddress && (
              <button
                className="clear-input"
                onClick={() => {
                  setSearchAddress("");
                  setSuggestions([]);
                }}
              >
                ✕
              </button>
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="suggestions-list">
              {suggestions.map((item, index) => (
                <div
                  key={index}
                  className="suggestion-item"
                  onClick={() => selectSuggestion(item)}
                >
                  <div className="suggestion-main">{item.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showDetails && (
          <div className="inline-details">
            <div className="inline-row-full">
              <input
                type="text"
                className="inline-input-small"
                placeholder="Кв"
                value={apartment}
                onChange={(e) => setApartment(e.target.value)}
              />
              <input
                type="text"
                className="inline-input-small"
                placeholder="Под"
                value={entrance}
                onChange={(e) => setEntrance(e.target.value)}
              />
              <input
                type="text"
                className="inline-input-small"
                placeholder="Эт"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
              />
            </div>
            <textarea
              className="inline-textarea"
              placeholder="Комментарий курьеру (домофон, ориентиры)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
            />
          </div>
        )}

        <button
          className="btn-confirm-address"
          onClick={confirmAddress}
          disabled={
            !searchAddress ||
            searchAddress === "Переместите метку на адрес" ||
            searchAddress === "Переместите метку точнее" ||
            searchAddress === "Ошибка определения адреса"
          }
        >
          Подтвердить адрес
        </button>
      </div>
    </div>
  );
};

export default AddressSelection;
