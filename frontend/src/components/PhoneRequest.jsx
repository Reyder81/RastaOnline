import React, { useState, useEffect } from "react";
import "./PhoneRequest.css";

const PhoneRequest = ({ onPhoneSubmitted }) => {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Получаем данные пользователя из Telegram
    const tg = window.Telegram?.WebApp;

    if (tg?.initDataUnsafe?.user) {
      const user = tg.initDataUnsafe.user;

      // Устанавливаем имя из Telegram
      const userName = user.first_name || "";
      setName(userName);

      console.log("👤 Данные пользователя Telegram:", user);

      // Проверяем, поделился ли пользователь телефоном ранее
      if (tg.initDataUnsafe.contact?.phone_number) {
        const phoneNumber = tg.initDataUnsafe.contact.phone_number.replace(
          /\D/g,
          ""
        );
        setPhone(
          phoneNumber.startsWith("998") ? phoneNumber : "998" + phoneNumber
        );
        console.log("✅ Телефон уже доступен:", phoneNumber);
      }
    }
  }, []);

  // Ручной ввод телефона
  const handlePhoneChange = (e) => {
    let value = e.target.value.replace(/\D/g, ""); // Только цифры

    // Форматирование для узбекских номеров
    if (value.startsWith("998")) {
      value = value.substring(0, 12); // +998XXXXXXXXX
    } else if (value.length > 0) {
      value = "998" + value;
      value = value.substring(0, 12);
    }

    setPhone(value);
  };

  // Форматирование для отображения
  const formatPhoneDisplay = (phoneNumber) => {
    if (!phoneNumber) return "";

    const cleaned = phoneNumber.replace(/\D/g, "");

    if (cleaned.startsWith("998") && cleaned.length === 12) {
      // +998 (XX) XXX-XX-XX
      return `+998 (${cleaned.substr(3, 2)}) ${cleaned.substr(
        5,
        3
      )}-${cleaned.substr(8, 2)}-${cleaned.substr(10, 2)}`;
    }

    return "+" + cleaned;
  };

  // Отправка данных
  const handleSubmit = () => {
    if (!phone || phone.length < 12) {
      alert("Пожалуйста, введите корректный номер телефона");
      return;
    }

    if (!name.trim()) {
      alert("Пожалуйста, введите ваше имя");
      return;
    }

    setLoading(true);

    const userData = {
      phone: "+" + phone,
      name: name.trim(),
      telegram_id: window.Telegram?.WebApp?.initDataUnsafe?.user?.id || null,
      username: window.Telegram?.WebApp?.initDataUnsafe?.user?.username || null,
    };

    console.log("💾 Сохраняем данные пользователя:", userData);

    // Сохраняем в localStorage
    localStorage.setItem("userData", JSON.stringify(userData));

    setTimeout(() => {
      setLoading(false);
      onPhoneSubmitted(userData);
    }, 500);
  };

  return (
    <div className="phone-request">
      <div className="phone-request-content">
        <div className="phone-icon">📱</div>

        <h1>Добро пожаловать в GlobalFood!</h1>
        <p className="phone-subtitle">
          Для оформления заказа нам нужны ваши контактные данные
        </p>

        <div className="phone-form">
          {/* Имя */}
          <div className="input-group">
            <label>Ваше имя</label>
            <input
              type="text"
              placeholder="Введите ваше имя"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-name"
            />
          </div>

          {/* Телефон */}
          <div className="input-group">
            <label>Номер телефона</label>

            <div className="phone-input-wrapper">
              <span className="phone-prefix">+</span>
              <input
                type="tel"
                placeholder="998 XX XXX XX XX"
                value={phone}
                onChange={handlePhoneChange}
                className="input-phone"
                maxLength="12"
              />
            </div>

            {phone && phone.length === 12 && (
              <div className="phone-formatted">
                ✓ {formatPhoneDisplay(phone)}
              </div>
            )}

            <small className="input-hint">
              Введите номер телефона в формате 998XXXXXXXXX
            </small>
          </div>

          {/* Кнопка продолжить */}
          <button
            className="btn-submit-phone"
            onClick={handleSubmit}
            disabled={loading || !phone || phone.length < 12 || !name}
          >
            {loading ? "Сохранение..." : "Продолжить →"}
          </button>

          <p className="privacy-note">
            Ваши данные защищены и используются только для обработки заказов
          </p>
        </div>
      </div>
    </div>
  );
};

export default PhoneRequest;
