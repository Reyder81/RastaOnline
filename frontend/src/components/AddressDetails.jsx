import React, { useState } from "react";
import { MapPin, Users, MessageSquare } from "lucide-react";
import "./AddressDetails.css";

function AddressDetails({ mapAddress, onConfirm, onBack }) {
  // Извлекаем адрес из объекта если это объект
  const initialAddress = typeof mapAddress === 'string' 
    ? mapAddress 
    : (mapAddress?.address || mapAddress?.fullAddress || "");
    
  const [formData, setFormData] = useState({
    fullAddress: initialAddress,
    entrance: "",
    floor: "",
    apartment: "",
    comment: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Очищаем ошибку при изменении поля
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullAddress.trim()) {
      newErrors.fullAddress = "Укажите адрес";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = () => {
    if (validateForm()) {
      onConfirm({
        fullAddress: formData.fullAddress,
        entrance: formData.entrance,
        floor: formData.floor,
        apartment: formData.apartment,
        comment: formData.comment,
        coordinates: mapAddress?.coordinates || null, // Передаем координаты из карты
      });
    }
  };

  return (
    <div className="address-details-overlay">
      <div className="address-details-modal">
        {/* Заголовок */}
        <div className="address-details-header">
          <button className="back-btn" onClick={onBack}>
            ← Вернуться
          </button>
          <h2 className="address-details-title">Уточните адрес</h2>
        </div>

        {/* Содержимое */}
        <div className="address-details-content">
          {/* Основной адрес */}
          <div className="form-group">
            <label className="form-label">
              <MapPin size={16} />
              Адрес (обязательно)
            </label>
            <input
              type="text"
              className={`form-input ${errors.fullAddress ? "error" : ""}`}
              value={formData.fullAddress}
              onChange={(e) => handleChange("fullAddress", e.target.value)}
              placeholder="Введите адрес доставки"
            />
            {errors.fullAddress && (
              <p className="error-message">{errors.fullAddress}</p>
            )}
          </div>

          {/* Подъезд */}
          <div className="form-group">
            <label className="form-label">Подъезд</label>
            <input
              type="text"
              className="form-input"
              value={formData.entrance}
              onChange={(e) => handleChange("entrance", e.target.value)}
              placeholder="1"
            />
          </div>

          {/* Этаж и квартира */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Этаж</label>
              <input
                type="number"
                className="form-input"
                value={formData.floor}
                onChange={(e) => handleChange("floor", e.target.value)}
                placeholder="3"
                min="1"
                max="100"
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <Users size={16} />
                Квартира
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.apartment}
                onChange={(e) => handleChange("apartment", e.target.value)}
                placeholder="15"
              />
            </div>
          </div>

          {/* Комментарий */}
          <div className="form-group">
            <label className="form-label">
              <MessageSquare size={16} />
              Комментарий (опционально)
            </label>
            <textarea
              className="form-input form-textarea"
              value={formData.comment}
              onChange={(e) => handleChange("comment", e.target.value)}
              placeholder="Код домофона, рядом с..., встретим у..., и т.д."
              rows="3"
            />
          </div>

          {/* Информационное сообщение */}
          <div className="address-info">
            <p>
              ℹ️ Точный адрес поможет нам быстрее найти вас и доставить заказ
            </p>
          </div>
        </div>

        {/* Кнопки */}
        <div className="address-details-footer">
          <button className="btn-cancel" onClick={onBack}>
            Отмена
          </button>
          <button className="btn-confirm" onClick={handleConfirm}>
            Сохранить адрес
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddressDetails;
