import React, { useState, useEffect } from "react";
import "./AddressForm.css";

function AddressForm({ initialAddress, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    city: "",
    street: "",
    house: "",
    entrance: "",
    floor: "",
    apartment: "",
    comment: "",
  });

  const [suggestions, setSuggestions] = useState({
    cities: [],
    streets: [],
    houses: [],
  });

  const [isLoadingStreets, setIsLoadingStreets] = useState(false);
  const [isLoadingHouses, setIsLoadingHouses] = useState(false);

  // Парсим начальный адрес если есть
  useEffect(() => {
    if (initialAddress) {
      const parts = initialAddress.split(",").map((p) => p.trim());
      setFormData((prev) => ({
        ...prev,
        city: parts[0] || "",
        street: parts[1] || "",
        house: parts[2] || "",
      }));
    }
  }, [initialAddress]);

  // Поиск города через Yandex Geocoder
  const searchCity = async (query) => {
    if (query.length < 2) {
      setSuggestions((prev) => ({ ...prev, cities: [] }));
      return;
    }

    try {
      const response = await fetch(
        `https://geocode-maps.yandex.ru/1.x/?apikey=55158d83-46f7-4973-b2af-a2dd964a63f4&geocode=${encodeURIComponent(
          query
        )}&kind=locality&results=5&format=json`
      );
      const data = await response.json();

      const cities = data.response.GeoObjectCollection.featureMember.map(
        (item) => {
          const geo = item.GeoObject;
          return {
            name: geo.name,
            fullName: geo.description
              ? `${geo.name}, ${geo.description}`
              : geo.name,
          };
        }
      );

      setSuggestions((prev) => ({ ...prev, cities }));
    } catch (error) {
      console.error("Ошибка поиска города:", error);
    }
  };

  // Поиск улицы
  const searchStreet = async (city, query) => {
    if (!city || query.length < 2) {
      setSuggestions((prev) => ({ ...prev, streets: [] }));
      return;
    }

    setIsLoadingStreets(true);
    try {
      const searchQuery = `${city}, ${query}`;
      const response = await fetch(
        `https://geocode-maps.yandex.ru/1.x/?apikey=55158d83-46f7-4973-b2af-a2dd964a63f4&geocode=${encodeURIComponent(
          searchQuery
        )}&kind=street&results=10&format=json`
      );
      const data = await response.json();

      const streets = data.response.GeoObjectCollection.featureMember.map(
        (item) => {
          const geo = item.GeoObject;
          return geo.name;
        }
      );

      setSuggestions((prev) => ({ ...prev, streets }));
    } catch (error) {
      console.error("Ошибка поиска улицы:", error);
    } finally {
      setIsLoadingStreets(false);
    }
  };

  // Поиск дома
  const searchHouse = async (city, street, query) => {
    if (!city || !street || query.length < 1) {
      setSuggestions((prev) => ({ ...prev, houses: [] }));
      return;
    }

    setIsLoadingHouses(true);
    try {
      const searchQuery = `${city}, ${street}, ${query}`;
      const response = await fetch(
        `https://geocode-maps.yandex.ru/1.x/?apikey=55158d83-46f7-4973-b2af-a2dd964a63f4&geocode=${encodeURIComponent(
          searchQuery
        )}&kind=house&results=10&format=json`
      );
      const data = await response.json();

      const houses = data.response.GeoObjectCollection.featureMember.map(
        (item) => {
          const geo = item.GeoObject;
          const addressLine =
            geo.metaDataProperty.GeocoderMetaData.Address.formatted;
          const houseMatch = addressLine.match(/\d+[а-яА-Я]?/);
          return houseMatch ? houseMatch[0] : geo.name;
        }
      );

      setSuggestions((prev) => ({ ...prev, houses: [...new Set(houses)] }));
    } catch (error) {
      console.error("Ошибка поиска дома:", error);
    } finally {
      setIsLoadingHouses(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Запускаем поиск в зависимости от поля
    if (field === "city") {
      searchCity(value);
    } else if (field === "street") {
      searchStreet(formData.city, value);
    } else if (field === "house") {
      searchHouse(formData.city, formData.street, value);
    }
  };

  const selectSuggestion = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Очищаем подсказки после выбора
    if (field === "city") {
      setSuggestions((prev) => ({ ...prev, cities: [] }));
    } else if (field === "street") {
      setSuggestions((prev) => ({ ...prev, streets: [] }));
    } else if (field === "house") {
      setSuggestions((prev) => ({ ...prev, houses: [] }));
    }
  };

  const handleSubmit = async () => {
    if (!formData.city || !formData.street || !formData.house) {
      alert("Пожалуйста, заполните город, улицу и дом");
      return;
    }

    // Получаем координаты адреса
    let coordinates = null;
    try {
      const addressQuery = `${formData.city}, ${formData.street}, ${formData.house}`;
      const response = await fetch(
        `https://geocode-maps.yandex.ru/1.x/?apikey=55158d83-46f7-4973-b2af-a2dd964a63f4&geocode=${encodeURIComponent(
          addressQuery
        )}&format=json`
      );
      const data = await response.json();
      
      const geoObject = data.response.GeoObjectCollection.featureMember[0]?.GeoObject;
      if (geoObject) {
        const pos = geoObject.Point.pos.split(" ");
        coordinates = [parseFloat(pos[1]), parseFloat(pos[0])]; // [lat, lon]
        console.log("📍 Координаты получены:", coordinates);
      }
    } catch (error) {
      console.error("❌ Ошибка получения координат:", error);
    }

    const fullAddress = {
      main: `${formData.city}, ${formData.street}, ${formData.house}`,
      street: formData.street,
      house: formData.house,
      entrance: formData.entrance,
      floor: formData.floor,
      apartment: formData.apartment,
      comment: formData.comment,
      fullAddress: `${formData.city}, ${formData.street}, ${formData.house}${
        formData.apartment ? `, кв. ${formData.apartment}` : ""
      }`,
      coordinates: coordinates, // ✅ Добавляем координаты
    };

    console.log("💾 Сохраняем адрес с координатами:", fullAddress);
    onSave(fullAddress);
  };

  return (
    <div className="address-form">
      <h2 className="address-form-title">Адрес доставки</h2>

      {/* Город */}
      <div className="form-group">
        <label className="form-label">
          <span className="form-icon">📍</span>
          Город *
        </label>
        <input
          type="text"
          className="form-input"
          placeholder="Начните вводить название города"
          value={formData.city}
          onChange={(e) => handleChange("city", e.target.value)}
        />
        {suggestions.cities.length > 0 && (
          <div className="suggestions-list">
            {suggestions.cities.map((city, index) => (
              <div
                key={index}
                className="suggestion-item"
                onClick={() => selectSuggestion("city", city.name)}
              >
                {city.fullName}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Улица */}
      <div className="form-group">
        <label className="form-label">
          <span className="form-icon">🛣</span>
          Улица *
        </label>
        <input
          type="text"
          className="form-input"
          placeholder="Начните вводить название улицы"
          value={formData.street}
          onChange={(e) => handleChange("street", e.target.value)}
          disabled={!formData.city}
        />
        {isLoadingStreets && <div className="loading-hint">Поиск...</div>}
        {suggestions.streets.length > 0 && (
          <div className="suggestions-list">
            {suggestions.streets.map((street, index) => (
              <div
                key={index}
                className="suggestion-item"
                onClick={() => selectSuggestion("street", street)}
              >
                {street}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Дом */}
      <div className="form-group">
        <label className="form-label">
          <span className="form-icon">🏠</span>
          Дом *
        </label>
        <input
          type="text"
          className="form-input"
          placeholder="Номер дома"
          value={formData.house}
          onChange={(e) => handleChange("house", e.target.value)}
          disabled={!formData.street}
        />
        {isLoadingHouses && <div className="loading-hint">Поиск...</div>}
        {suggestions.houses.length > 0 && (
          <div className="suggestions-list">
            {suggestions.houses.map((house, index) => (
              <div
                key={index}
                className="suggestion-item"
                onClick={() => selectSuggestion("house", house)}
              >
                {house}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Дополнительная информация */}
      <div className="form-row">
        <div className="form-group form-group-small">
          <label className="form-label">
            <span className="form-icon">🚪</span>
            Подъезд
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="№"
            value={formData.entrance}
            onChange={(e) => handleChange("entrance", e.target.value)}
          />
        </div>

        <div className="form-group form-group-small">
          <label className="form-label">
            <span className="form-icon">🏢</span>
            Этаж
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="№"
            value={formData.floor}
            onChange={(e) => handleChange("floor", e.target.value)}
          />
        </div>

        <div className="form-group form-group-small">
          <label className="form-label">
            <span className="form-icon">🏠</span>
            Квартира
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="№"
            value={formData.apartment}
            onChange={(e) => handleChange("apartment", e.target.value)}
          />
        </div>
      </div>

      {/* Комментарий */}
      <div className="form-group">
        <label className="form-label">Комментарий к адресу</label>
        <textarea
          className="form-textarea"
          placeholder="Например: домофон не работает, звоните заранее"
          value={formData.comment}
          onChange={(e) => handleChange("comment", e.target.value)}
          rows="3"
        />
      </div>

      {/* Кнопки */}
      <div className="form-actions">
        <button className="btn-cancel" onClick={onCancel}>
          Отмена
        </button>
        <button className="btn-save" onClick={handleSubmit}>
          Сохранить адрес
        </button>
      </div>
    </div>
  );
}

export default AddressForm;
