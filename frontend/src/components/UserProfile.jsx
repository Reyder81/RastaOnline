import React, { useState } from "react";
import "./UserProfile.css";

function UserProfile({ userData, onClose, onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: userData?.name || "",
    phone: userData?.phone || "",
    email: userData?.email || "",
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(formData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFormData({
      name: userData?.name || "",
      phone: userData?.phone || "",
      email: userData?.email || "",
    });
    setIsEditing(false);
  };

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div
        className="profile-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="profile-header">
          <h2 className="profile-title">Личный кабинет</h2>
          <button className="profile-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="profile-body">
          {/* Аватар */}
          <div className="profile-avatar-section">
            <div className="profile-avatar">
              <span className="profile-avatar-icon">👤</span>
            </div>
            <div className="profile-username">
              {userData?.username || "Пользователь"}
            </div>
          </div>

          {/* Информация */}
          <div className="profile-info-section">
            {/* Имя */}
            <div className="profile-field">
              <label className="profile-label">Имя</label>
              {isEditing ? (
                <input
                  type="text"
                  className="profile-input"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="Введите имя"
                />
              ) : (
                <div className="profile-value">
                  {userData?.name || "Не указано"}
                </div>
              )}
            </div>

            {/* Телефон */}
            <div className="profile-field">
              <label className="profile-label">Телефон</label>
              {isEditing ? (
                <input
                  type="tel"
                  className="profile-input"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="+998 XX XXX XX XX"
                />
              ) : (
                <div className="profile-value">
                  {userData?.phone || "Не указано"}
                </div>
              )}
            </div>

            {/* Email */}
            <div className="profile-field">
              <label className="profile-label">Email</label>
              {isEditing ? (
                <input
                  type="email"
                  className="profile-input"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="example@mail.com"
                />
              ) : (
                <div className="profile-value">
                  {userData?.email || "Не указано"}
                </div>
              )}
            </div>

            {/* Telegram ID (только для чтения) */}
            <div className="profile-field">
              <label className="profile-label">Telegram ID</label>
              <div className="profile-value profile-value-readonly">
                {userData?.telegram_id || "N/A"}
              </div>
            </div>
          </div>

          {/* Кнопки */}
          <div className="profile-actions">
            {isEditing ? (
              <>
                <button
                  className="profile-btn profile-btn-cancel"
                  onClick={handleCancel}
                >
                  Отмена
                </button>
                <button
                  className="profile-btn profile-btn-save"
                  onClick={handleSave}
                >
                  Сохранить
                </button>
              </>
            ) : (
              <button
                className="profile-btn profile-btn-edit"
                onClick={() => setIsEditing(true)}
              >
                Редактировать
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
