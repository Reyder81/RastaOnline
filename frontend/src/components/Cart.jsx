import React, { useState, useEffect } from "react";
import {
  MapPin,
  Plus,
  Edit,
  X,
  ShoppingBag,
  Trash2,
  Minus,
} from "lucide-react";
import "./Cart.css";

const API_URL = "https://www.globalfood.uz/api";

const Cart = ({ cart, onClose, onUpdateQuantity, onRemoveItem, total }) => {
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [telegramUserId, setTelegramUserId] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      const user = tg.initDataUnsafe?.user;
      if (user) {
        setTelegramUserId(user.id);
        setCustomerName(
          `${user.first_name || ""} ${user.last_name || ""}`.trim()
        );
      }
    } else {
      setTelegramUserId(661735730);
      setCustomerName("Тестовый пользователь");
    }
  }, []);

  useEffect(() => {
    if (telegramUserId) {
      loadSavedAddresses();
    }
  }, [telegramUserId]);

  const loadSavedAddresses = async () => {
    try {
      const response = await fetch(
        `${API_URL}/address.php?telegram_user_id=${telegramUserId}`
      );
      const data = await response.json();
      if (data.success) {
        setSavedAddresses(data.addresses);
        const defaultAddr = data.addresses.find(
          (addr) => addr.is_default === 1
        );
        if (defaultAddr && !selectedAddress) {
          setSelectedAddress(defaultAddr);
        }
      }
    } catch (error) {
      console.error("Ошибка загрузки адресов:", error);
    }
  };

  const handleCheckout = async () => {
    if (!selectedAddress) {
      alert("⚠️ Пожалуйста, выберите адрес доставки");
      return;
    }

    if (!customerPhone) {
      alert("⚠️ Пожалуйста, укажите номер телефона");
      return;
    }

    const orderData = {
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_telegram: telegramUserId,
      delivery_address: `${selectedAddress.city}, ${selectedAddress.address}`,
      delivery_details: {
        apartment: selectedAddress.apartment,
        entrance: selectedAddress.entrance,
        floor: selectedAddress.floor,
        intercom: selectedAddress.intercom,
        comment: selectedAddress.comment,
      },
      items: cart.map((item) => ({
        product_id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
      })),
      total: total,
    };

    try {
      const response = await fetch(`${API_URL}/order.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (data.success) {
        alert("✅ Заказ успешно оформлен!");

        // ИСПРАВЛЕНО: Правильно очищаем корзину
        const itemIds = cart.map((item) => item.id);
        itemIds.forEach((id) => onRemoveItem(id));

        // Закрываем корзину
        setTimeout(() => {
          onClose();
        }, 500);
      } else {
        alert(
          "❌ Ошибка при оформлении заказа: " +
            (data.error || "Неизвестная ошибка")
        );
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("❌ Ошибка при оформлении заказа");
    }
  };

  const openAddressSelection = () => {
    setShowAddressModal(true);
  };

  const selectAddress = (addr) => {
    setSelectedAddress(addr);
    setShowAddressModal(false);
  };

  if (cart.length === 0) {
    return (
      <div className="cart-modal" onClick={onClose}>
        <div
          className="cart-content empty-cart"
          onClick={(e) => e.stopPropagation()}
        >
          <button className="close-btn" onClick={onClose}>
            <X />
          </button>

          <div className="empty-cart-content">
            <ShoppingBag size={80} className="empty-cart-icon" />
            <h2>Корзина пуста</h2>
            <p>Добавьте товары из каталога</p>
            <button className="continue-shopping-btn" onClick={onClose}>
              Продолжить покупки
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-modal" onClick={onClose}>
      <div className="cart-content" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <h2>
            <ShoppingBag size={24} />
            Корзина ({cart.reduce((sum, item) => sum + item.quantity, 0)})
          </h2>
          <button className="close-btn" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="cart-body">
          <div className="cart-items">
            {cart.map((item) => (
              <div key={item.id} className="cart-item">
                <img
                  src={item.image || "https://via.placeholder.com/80"}
                  alt={item.name}
                  className="cart-item-image"
                />
                <div className="cart-item-details">
                  <h4>{item.name}</h4>
                  <p className="cart-item-price">
                    {item.price.toLocaleString("ru-RU")} сум
                  </p>
                </div>
                <div className="cart-item-actions">
                  <div className="quantity-controls">
                    <button
                      onClick={() =>
                        onUpdateQuantity(item.id, item.quantity - 1)
                      }
                      className="quantity-btn"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="quantity">{item.quantity}</span>
                    <button
                      onClick={() =>
                        onUpdateQuantity(item.id, item.quantity + 1)
                      }
                      className="quantity-btn"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="remove-btn"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="delivery-section">
            <h3>Адрес доставки</h3>
            {selectedAddress ? (
              <div className="selected-address" onClick={openAddressSelection}>
                <MapPin className="address-icon" />
                <div className="address-info">
                  <p className="address-city">{selectedAddress.city}</p>
                  <p className="address-text">{selectedAddress.address}</p>
                  {selectedAddress.apartment && (
                    <p className="address-details">
                      кв. {selectedAddress.apartment}
                      {selectedAddress.entrance &&
                        `, подъезд ${selectedAddress.entrance}`}
                    </p>
                  )}
                </div>
                <Edit className="edit-icon" />
              </div>
            ) : (
              <button
                className="add-address-btn"
                onClick={openAddressSelection}
              >
                <Plus size={20} />
                Добавить адрес доставки
              </button>
            )}
          </div>

          <div className="contact-section">
            <h3>Контактные данные</h3>
            <input
              type="text"
              placeholder="Ваше имя"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="contact-input"
            />
            <input
              type="tel"
              placeholder="Номер телефона (+998)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="contact-input"
            />
          </div>
        </div>

        <div className="cart-footer">
          <div className="cart-total">
            <span>Итого:</span>
            <span className="total-amount">
              {total.toLocaleString("ru-RU")} сум
            </span>
          </div>
          <button
            className="checkout-btn"
            onClick={handleCheckout}
            disabled={!selectedAddress || !customerPhone}
          >
            Оформить заказ
          </button>
        </div>
      </div>

      {showAddressModal && (
        <div className="address-modal">
          <div className="address-modal-content">
            <div className="address-modal-header">
              <h3>Выберите адрес</h3>
              <button
                onClick={() => setShowAddressModal(false)}
                className="close-btn"
              >
                <X />
              </button>
            </div>

            <div className="address-list">
              {savedAddresses.length === 0 ? (
                <div className="no-addresses">
                  <MapPin size={48} className="no-addresses-icon" />
                  <p>У вас пока нет сохранённых адресов</p>
                  <button
                    className="add-new-address-btn"
                    onClick={() => {
                      window.location.hash = "address";
                      setShowAddressModal(false);
                    }}
                  >
                    <Plus size={20} />
                    Добавить адрес
                  </button>
                </div>
              ) : (
                <>
                  {savedAddresses.map((addr) => (
                    <div
                      key={addr.address_id}
                      className={`address-item ${
                        selectedAddress?.address_id === addr.address_id
                          ? "selected"
                          : ""
                      }`}
                      onClick={() => selectAddress(addr)}
                    >
                      <MapPin className="address-item-icon" />
                      <div className="address-item-info">
                        <p className="address-item-city">{addr.city}</p>
                        <p className="address-item-text">{addr.address}</p>
                        {addr.apartment && (
                          <p className="address-item-details">
                            кв. {addr.apartment}
                            {addr.entrance && `, подъезд ${addr.entrance}`}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}

                  <button
                    className="add-new-address-btn"
                    onClick={() => {
                      window.location.hash = "address";
                      setShowAddressModal(false);
                    }}
                  >
                    <Plus size={20} />
                    Добавить новый адрес
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
