import React, { useState, useEffect } from "react";
import axios from "axios";
import CitySelection from "./components/CitySelection";
import HeaderSheet from "./components/HeaderSheet";
import CategoriesSheet from "./components/CategoriesSheet";
import AddressSelection from "./components/AddressSelection";
import PhoneRequest from "./components/PhoneRequest";
import PromoBanners from "./components/PromoBanners";
import AddressForm from "./components/AddressForm";
import UserProfile from "./components/UserProfile";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(null);
  const [city, setCity] = useState(null);
  const [userData, setUserData] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [productQuantity, setProductQuantity] = useState(1);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showCityConfirm, setShowCityConfirm] = useState(false);
  const [showAddressPrompt, setShowAddressPrompt] = useState(false);
  const [showAddressFormModal, setShowAddressFormModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const API_BASE = "https://www.globalfood.uz/api";

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      try {
        tg.expand();
        tg.ready();
        console.log("✅ Telegram Mini App настроен");
      } catch (error) {
        console.error("Ошибка настройки Telegram:", error);
      }
    }

    const savedUserData = localStorage.getItem("userData");
    if (savedUserData) {
      try {
        setUserData(JSON.parse(savedUserData));
      } catch (error) {
        console.error("Ошибка данных пользователя:", error);
      }
    }

    const savedAddress = localStorage.getItem("deliveryAddress");
    if (savedAddress) {
      try {
        setDeliveryAddress(JSON.parse(savedAddress));
      } catch (error) {
        console.error("Ошибка адреса:", error);
      }
    }

    const savedCity = localStorage.getItem("city");
    if (savedCity) {
      try {
        const parsedCity = JSON.parse(savedCity);
        setCity(parsedCity);
        const savedAddr = localStorage.getItem("deliveryAddress");
        if (!savedAddr) {
          setShowAddressPrompt(true);
        }
      } catch (error) {
        console.error("Ошибка города:", error);
        setCity({ id: 1, name: "Ташкент", coords: [41.2995, 69.2401] });
        setShowCityConfirm(true);
      }
    } else {
      setCity({ id: 1, name: "Ташкент", coords: [41.2995, 69.2401] });
      setShowCityConfirm(true);
    }

    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (error) {
        console.error("Ошибка загрузки корзины:", error);
      }
    }
  }, []);

  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem("cart", JSON.stringify(cart));
    } else {
      localStorage.removeItem("cart");
    }
  }, [cart]);

  const handleCitySelected = (selectedCity) => {
    setCity(selectedCity);
    localStorage.setItem("city", JSON.stringify(selectedCity));
    setShowCityModal(false);
    setShowCityConfirm(false);
    if (!deliveryAddress) {
      setShowAddressPrompt(true);
    }
  };

  const handleCityConfirm = () => {
    localStorage.setItem("city", JSON.stringify(city));
    setShowCityConfirm(false);
    if (!deliveryAddress) {
      setShowAddressPrompt(true);
    }
  };

  const handleCityChangeRequest = () => {
    setShowCityConfirm(false);
    setShowCityModal(true);
  };

  const handlePhoneSubmitted = (user) => {
    setUserData(user);
    localStorage.setItem("userData", JSON.stringify(user));
  };

  const handleAddressSelected = (address) => {
    localStorage.setItem("deliveryAddress", JSON.stringify(address));
    setDeliveryAddress(address);
    setShowAddressModal(false);
    setShowAddressFormModal(false);
    setShowAddressPrompt(false);
  };

  const changeAddress = () => {
    setShowAddressPrompt(false);
    setShowAddressFormModal(true);
  };

  const handleSaveAddressForm = (addressData) => {
    const formattedAddress = {
      fullAddress: addressData.fullAddress,
      street: addressData.street,
      house: addressData.house,
      entrance: addressData.entrance,
      floor: addressData.floor,
      apartment: addressData.apartment,
      comment: addressData.comment,
    };
    localStorage.setItem("deliveryAddress", JSON.stringify(formattedAddress));
    setDeliveryAddress(formattedAddress);
    setShowAddressFormModal(false);
    setShowAddressPrompt(false);
  };

  const handleProfileClick = () => {
    setShowProfile(true);
  };

  const handleProfileSave = (newData) => {
    const updatedUser = { ...userData, ...newData };
    setUserData(updatedUser);
    localStorage.setItem("userData", JSON.stringify(updatedUser));
    setShowProfile(false);
  };

  const loadProductsByCategory = (categoryId) => {
    setLoading(true);
    setSelectedCategory(categoryId);
    const url = `${API_BASE}/products.php?category_id=${categoryId}`;
    console.log("📦 Загружаем товары категории:", categoryId);
    axios
      .get(url)
      .then((response) => {
        let products = response.data;
        if (response.data.products) {
          products = response.data.products;
        }
        if (!Array.isArray(products)) {
          console.error("Неверный формат данных:", products);
          products = [];
        }
        products = products.map((product) => ({
          ...product,
          product_id: product.id || product.product_id,
          price: parseFloat(product.price) || 0,
          image: product.image || "https://via.placeholder.com/300",
          unit: product.unit || "шт",
          name: product.name || "Без названия",
        }));
        console.log("✅ Товаров загружено:", products.length);
        setProducts(products);
        setLoading(false);
      })
      .catch((error) => {
        console.error("❌ Ошибка загрузки товаров:", error);
        setProducts([]);
        setLoading(false);
      });
  };

  const loadProductsBySearch = (query) => {
    const q = (query || "").trim();
    if (q.length < 2) {
      setSelectedCategory(null);
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setSelectedCategory("search");
    const url = `${API_BASE}/products.php?search=${encodeURIComponent(q)}`;
    console.log("🔎 Поиск товаров:", q);
    axios
      .get(url)
      .then((response) => {
        let products = response.data;
        if (response.data.products) {
          products = response.data.products;
        }
        if (!Array.isArray(products)) {
          console.error("Неверный формат данных:", products);
          products = [];
        }
        products = products.map((product) => ({
          ...product,
          product_id: product.id || product.product_id,
          price: parseFloat(product.price) || 0,
          image: product.image || "https://via.placeholder.com/300",
          unit: product.unit || "шт",
          name: product.name || "Без названия",
        }));
        console.log("🔎 Найдено товаров:", products.length);
        setProducts(products);
        setLoading(false);
      })
      .catch((error) => {
        console.error("❌ Ошибка поиска:", error);
        setProducts([]);
        setLoading(false);
      });
  };

  const backToCategories = () => {
    setSelectedCategory(null);
    setProducts([]);
  };

  const openProductModal = (product) => {
    axios
      .get(
        `${API_BASE}/products.php?action=product&id=${
          product.product_id || product.id
        }`
      )
      .then((response) => {
        setSelectedProduct(response.data);
        setProductQuantity(1);
      })
      .catch((error) => {
        console.error("Ошибка загрузки товара:", error);
        setSelectedProduct(product);
        setProductQuantity(1);
      });
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    setProductQuantity(1);
  };

  const addFromModal = () => {
    if (!selectedProduct) return;
    const productId = selectedProduct.product_id || selectedProduct.id;
    const existingItem = cart.find(
      (item) => (item.product_id || item.id) === productId
    );
    if (existingItem) {
      setCart(
        cart.map((item) =>
          (item.product_id || item.id) === productId
            ? { ...item, quantity: item.quantity + productQuantity }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          ...selectedProduct,
          product_id: productId,
          id: productId,
          quantity: productQuantity,
        },
      ]);
    }
    closeProductModal();
  };

  const quickAddToCart = (e, product) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const productId = product.product_id || product.id;
    const existingItem = cart.find(
      (item) => (item.product_id || item.id) === productId
    );
    if (existingItem) {
      setCart(
        cart.map((item) =>
          (item.product_id || item.id) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        { ...product, product_id: productId, id: productId, quantity: 1 },
      ]);
    }
  };

  const updateQuantity = (productId, delta, e) => {
    if (e) e.stopPropagation();
    setCart(
      cart
        .map((item) => {
          if ((item.product_id || item.id) === productId) {
            const newQuantity = item.quantity + delta;
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => (item.product_id || item.id) !== productId));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + parseFloat(item.price) * item.quantity,
    0
  );

  const checkout = () => {
    if (cart.length === 0) return;
    if (!deliveryAddress) {
      alert("Пожалуйста, укажите адрес доставки");
      setShowAddressFormModal(true);
      return;
    }
    if (!userData?.phone) {
      alert("Пожалуйста, укажите номер телефона");
      return;
    }
    const orderData = {
      products: cart.map((item) => ({
        id: item.id || item.product_id,
        name: item.name,
        price: parseFloat(item.price),
        quantity: item.quantity,
      })),
      total: parseFloat(totalPrice.toFixed(0)),
      address: deliveryAddress,
      customer: {
        name: userData?.name || "Клиент",
        phone: userData?.phone || "",
        telegram_id:
          userData?.telegram_id ||
          window.Telegram?.WebApp?.initDataUnsafe?.user?.id ||
          "web_user",
        username: userData?.username || "",
      },
    };
    console.log("📦 Отправляем заказ:", orderData);
    axios
      .post(`${API_BASE}/order.php`, orderData, {
        headers: { "Content-Type": "application/json" },
      })
      .then((response) => {
        const orderNumber = response.data.order_id || "N/A";
        alert(
          `✅ Заказ #${orderNumber} оформлен!\n\n📞 Мы свяжемся с вами: ${userData?.phone}\n\nСпасибо! 🎉`
        );
        setCart([]);
        setShowCart(false);
        localStorage.removeItem("cart");
      })
      .catch((error) => {
        console.error("Ошибка оформления заказа:", error);
        alert("Ошибка: " + (error.response?.data?.error || error.message));
      });
  };

  const getCartQuantity = (productId) => {
    const item = cart.find(
      (item) => (item.product_id || item.id) === productId
    );
    return item ? item.quantity : 0;
  };

  if (!userData) {
    return <PhoneRequest onPhoneSubmitted={handlePhoneSubmitted} />;
  }

  if (showCityModal) {
    return (
      <CitySelection onCitySelected={handleCitySelected} currentCity={city} />
    );
  }

  if (showAddressModal) {
    return <AddressSelection onAddressSelected={handleAddressSelected} />;
  }

  return (
    <div className="app-wrapper">
      <div className="app-container">
        <HeaderSheet
          city={city}
          address={deliveryAddress}
          onChangeAddress={changeAddress}
          showCityConfirm={showCityConfirm}
          showAddressPrompt={showAddressPrompt}
          onCityConfirm={handleCityConfirm}
          onCityChange={handleCityChangeRequest}
          onProfileClick={handleProfileClick}
        />

        {!showCart ? (
          <>
            {!selectedCategory && <PromoBanners />}

            {selectedCategory === null ? (
              <CategoriesSheet
                onCategorySelect={loadProductsByCategory}
                onSearchQuery={loadProductsBySearch}
                onProductClick={openProductModal}
                cartItems={cart}
                onAddToCart={(product) => quickAddToCart(null, product)}
                onUpdateQuantity={updateQuantity}
              />
            ) : (
              <div className="products-container-fixed">
                <button
                  className="back-to-categories"
                  onClick={backToCategories}
                >
                  ← Назад к категориям
                </button>
                {loading ? (
                  <div className="loading">
                    <div className="spinner"></div>
                    <div className="loading-text">
                      {selectedCategory === "search"
                        ? "Ищем товары…"
                        : "Загружаем товары..."}
                    </div>
                  </div>
                ) : products.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">🔎</div>
                    <h3 className="empty-title">Ничего не найдено</h3>
                    <p className="empty-text">
                      {selectedCategory === "search"
                        ? "Попробуйте другой запрос"
                        : "Попробуйте выбрать другую категорию"}
                    </p>
                  </div>
                ) : (
                  <div className="products-grid-fixed">
                    {products.map((product) => {
                      const productId = product.product_id || product.id;
                      const cartQty = getCartQuantity(productId);
                      return (
                        <div
                          key={productId}
                          className="product-card"
                          onClick={() => openProductModal(product)}
                        >
                          <div className="product-image-wrapper">
                            <img
                              src={
                                product.image ||
                                "https://via.placeholder.com/300"
                              }
                              alt={product.name}
                              className="product-image"
                              onError={(e) => {
                                e.target.src =
                                  "https://via.placeholder.com/300";
                              }}
                            />
                          </div>
                          <div className="product-info">
                            <h3 className="product-name">{product.name}</h3>
                            <div className="product-price-row">
                              <span className="product-price">
                                {parseFloat(product.price).toFixed(0)} сум
                              </span>
                            </div>
                            <div className="product-actions">
                              {cartQty === 0 ? (
                                <button
                                  className="add-to-cart-button"
                                  onClick={(e) => quickAddToCart(e, product)}
                                >
                                  В корзину
                                </button>
                              ) : (
                                <div className="quantity-selector">
                                  <button
                                    className="quantity-button"
                                    onClick={(e) =>
                                      updateQuantity(productId, -1, e)
                                    }
                                  >
                                    −
                                  </button>
                                  <span className="quantity-value">
                                    {cartQty}
                                  </span>
                                  <button
                                    className="quantity-button"
                                    onClick={(e) =>
                                      updateQuantity(productId, 1, e)
                                    }
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="cart-container-fixed">
            <div className="cart-header">
              <button
                className="back-button"
                onClick={() => setShowCart(false)}
              >
                ←
              </button>
              <h2 className="cart-title">Корзина</h2>
              <div style={{ width: "40px" }}></div>
            </div>
            {cart.length === 0 ? (
              <div className="empty-cart">
                <div className="empty-icon">🛒</div>
                <h3 className="empty-title">Корзина пуста</h3>
                <p className="empty-text">
                  Добавьте товары для оформления заказа
                </p>
                <button
                  className="checkout-button"
                  onClick={() => setShowCart(false)}
                >
                  Перейти к покупкам
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => {
                    const itemId = item.product_id || item.id;
                    return (
                      <div key={itemId} className="cart-item">
                        <img
                          src={item.image || "https://via.placeholder.com/80"}
                          alt={item.name}
                          className="cart-item-image"
                          onError={(e) => {
                            e.target.src = "https://via.placeholder.com/80";
                          }}
                        />
                        <div className="cart-item-info">
                          <div className="cart-item-name">{item.name}</div>
                          <div className="cart-item-price">
                            {parseFloat(item.price).toFixed(0)} сум
                          </div>
                        </div>
                        <div className="cart-item-controls">
                          <div className="quantity-selector">
                            <button
                              className="quantity-button"
                              onClick={() => updateQuantity(itemId, -1)}
                            >
                              −
                            </button>
                            <span className="quantity-value">
                              {item.quantity}
                            </span>
                            <button
                              className="quantity-button"
                              onClick={() => updateQuantity(itemId, 1)}
                            >
                              +
                            </button>
                          </div>
                          <button
                            className="remove-button"
                            onClick={() => removeFromCart(itemId)}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-summary">
                  <div className="price-breakdown">
                    <div className="price-row">
                      <span className="price-label">Товары ({totalItems})</span>
                      <span className="price-value">
                        {totalPrice.toFixed(0)} сум
                      </span>
                    </div>
                    <div className="price-row">
                      <span className="price-label">Доставка</span>
                      <span className="price-value discount">Бесплатно</span>
                    </div>
                  </div>
                  <div className="total-row">
                    <span className="total-label">Итого</span>
                    <span className="total-price">
                      {totalPrice.toFixed(0)} сум
                    </span>
                  </div>
                  <button className="checkout-button" onClick={checkout}>
                    Оформить заказ
                  </button>
                  <button
                    className="continue-shopping"
                    onClick={() => setShowCart(false)}
                  >
                    Продолжить покупки
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {!showCart && cart.length > 0 && (
          <div
            className="floating-cart-fixed"
            onClick={() => setShowCart(true)}
          >
            <div className="cart-info">
              <div className="cart-icon-wrapper">
                <span>🛒</span>
                <div className="cart-badge">{totalItems}</div>
              </div>
              <span className="cart-text">Корзина</span>
            </div>
            <span className="cart-price">{totalPrice.toFixed(0)} сум</span>
          </div>
        )}

        {selectedProduct && (
          <div className="modal-overlay" onClick={closeProductModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-handle-wrapper">
                <div className="modal-handle"></div>
              </div>
              <div className="modal-image-wrapper">
                <img
                  src={
                    selectedProduct.image || "https://via.placeholder.com/400"
                  }
                  alt={selectedProduct.name}
                  className="modal-image"
                  onError={(e) => {
                    e.target.src = "https://via.placeholder.com/400";
                  }}
                />
                <button className="modal-close" onClick={closeProductModal}>
                  ✕
                </button>
              </div>
              <div className="modal-body">
                <h2 className="modal-title">{selectedProduct.name}</h2>
                {selectedProduct.description && (
                  <p className="modal-description">
                    {selectedProduct.description}
                  </p>
                )}
                <div className="modal-quantity-label">Количество</div>
                <div className="modal-quantity-selector">
                  <button
                    className="modal-quantity-button"
                    onClick={() =>
                      setProductQuantity(Math.max(1, productQuantity - 1))
                    }
                    disabled={productQuantity <= 1}
                  >
                    −
                  </button>
                  <span className="modal-quantity-value">
                    {productQuantity}
                  </span>
                  <button
                    className="modal-quantity-button"
                    onClick={() => setProductQuantity(productQuantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="modal-footer">
                <button className="modal-add-button" onClick={addFromModal}>
                  <span className="modal-button-price">
                    {(
                      parseFloat(selectedProduct.price) * productQuantity
                    ).toFixed(0)}{" "}
                    сум
                  </span>
                  <span className="modal-button-icon">+</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {showAddressFormModal && (
          <div
            className="modal-overlay"
            onClick={() => setShowAddressFormModal(false)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              <AddressForm
                initialAddress={deliveryAddress?.fullAddress}
                onSave={handleSaveAddressForm}
                onCancel={() => setShowAddressFormModal(false)}
              />
            </div>
          </div>
        )}

        {showProfile && (
          <UserProfile
            userData={userData}
            onClose={() => setShowProfile(false)}
            onSave={handleProfileSave}
          />
        )}
      </div>
    </div>
  );
}

export default App;
