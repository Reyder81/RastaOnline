import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import axios from "axios";
import CitySelection from "./components/CitySelection";
import HeaderSheet from "./components/HeaderSheet";
import CategoriesSheet from "./components/CategoriesSheet";
import AddressSelection from "./components/AddressSelection";
import PhoneRequest from "./components/PhoneRequest";
import PromoBanners from "./components/PromoBanners";
import AddressForm from "./components/AddressForm";
import UserProfile from "./components/UserProfile";
import AddressDetails from "./components/AddressDetails";
import SkeletonGrid from "./components/SkeletonGrid";
import OrderHistory from "./components/OrderHistory";
import "./App.css";
import opencartAPI from "./services/api";
import analytics from "./services/analytics";
import telegram from "./services/telegram";

const LocationPicker = lazy(() => import("./components/LocationPicker"));

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [city, setCity] = useState(null);
  const [userData, setUserData] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedCategoryName, setSelectedCategoryName] = useState("");
  const [focusCategoriesSearch, setFocusCategoriesSearch] = useState(false);
  const [productQuantity, setProductQuantity] = useState(1);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showCityConfirm, setShowCityConfirm] = useState(false);
  const [showAddressPrompt, setShowAddressPrompt] = useState(false);
  const [showAddressFormModal, setShowAddressFormModal] = useState(false);
  const [showSavedAddressesModal, setShowSavedAddressesModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [showAddressDetails, setShowAddressDetails] = useState(false);
  const [mapAddress, setMapAddress] = useState(null);
  const [selectingCityForAddress, setSelectingCityForAddress] = useState(false); // флаг: выбираем город для адреса
  const [deliveryMethod, setDeliveryMethod] = useState("Доставка"); // Доставка или Самовывоз
  const [paymentMethod, setPaymentMethod] = useState("Наличные"); // Наличные или Карта
  const [deliverySlot, setDeliverySlot] = useState("asap");
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [orderHistory, setOrderHistory] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const searchTimeoutRef = useRef(null);

  // Восстановление состояния UI (категория, товар, корзина) из localStorage
  useEffect(() => {
    try {
      const storedCat = localStorage.getItem("selectedCategory");
      if (storedCat) {
        const parsed = JSON.parse(storedCat);
        if (parsed) {
          setSelectedCategory(parsed.id !== undefined ? parsed.id : parsed);
          setSelectedCategoryName(parsed.name || "");
        }
      }

      const storedProduct = localStorage.getItem("selectedProduct");
      if (storedProduct) {
        setSelectedProduct(JSON.parse(storedProduct));
      }

      const storedShowCart = localStorage.getItem("showCart");
      if (storedShowCart === "true") {
        setShowCart(true);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // При изменении выбранной категории — сохраняем в localStorage и загружаем товары
  useEffect(() => {
    try {
      localStorage.setItem(
        "selectedCategory",
        JSON.stringify({ id: selectedCategory, name: selectedCategoryName })
      );
    } catch (e) {}
    if (selectedCategory) {
      loadProductsByCategory(selectedCategory, selectedCategoryName);
    }
  }, [selectedCategory, selectedCategoryName]);

  // При изменении выбранного товара — сохраняем/удаляем
  useEffect(() => {
    try {
      if (selectedProduct) {
        localStorage.setItem(
          "selectedProduct",
          JSON.stringify(selectedProduct)
        );
      } else {
        localStorage.removeItem("selectedProduct");
      }
    } catch (e) {}
  }, [selectedProduct]);

  // Сохраняем состояние корзины (открыта/закрыта)
  useEffect(() => {
    try {
      localStorage.setItem("showCart", showCart ? "true" : "false");
    } catch (e) {}
  }, [showCart]);

  const deliverySlots = [
    { id: "asap", label: "Ближайший", note: "30–50 мин" },
    { id: "slot1", label: "10:00–12:00", note: "Сегодня" },
    { id: "slot2", label: "12:00–14:00", note: "Сегодня" },
    { id: "slot3", label: "18:00–20:00", note: "Сегодня" },
  ];

  const getSlotLabel = (slotId) => {
    const slot = deliverySlots.find((s) => s.id === slotId);
    return slot ? slot.label : "Ближайший";
  };

  const ORDER_URL =
    process.env.REACT_APP_ORDER_URL ||
    "https://www.globalfood.uz/api/order.php";
  const ORDER_WEBHOOK_URL =
    process.env.REACT_APP_ORDER_WEBHOOK_URL ||
    "https://www.globalfood.uz/api/bitrix_webhook_receiver.php";

  const logEvent = (name, payload = {}) => {
    analytics.trackEvent(name, payload);
  };

  const sendOrderToWebhook = (payload) => {
    if (!ORDER_WEBHOOK_URL) return;
    try {
      fetch(ORDER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    } catch (e) {
      // ignore
    }
  };

  const upsertSavedAddress = (address) => {
    if (!address) return;
    const fullAddress = address.fullAddress || address.main || "";
    if (!fullAddress) return;

    setSavedAddresses((prev) => {
      const next = [
        { ...address, fullAddress },
        ...prev.filter((a) => a.fullAddress !== fullAddress),
      ].slice(0, 5);
      localStorage.setItem("savedAddresses", JSON.stringify(next));
      return next;
    });
  };

  // ✅ ИНИЦИАЛИЗАЦИЯ: Загрузка данных из localStorage и настройка Telegram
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

    // Загружаем пользователя
    const savedUserData = localStorage.getItem("userData");
    if (savedUserData) {
      try {
        setUserData(JSON.parse(savedUserData));
      } catch (error) {
        console.error("Ошибка данных пользователя:", error);
      }
    }

    // Загружаем адрес
    const savedAddress = localStorage.getItem("deliveryAddress");
    if (savedAddress) {
      try {
        const parsedAddress = JSON.parse(savedAddress);
        setDeliveryAddress(parsedAddress);
        // Автодобавляем адрес из прошлой сессии в избранные
        setSavedAddresses((prev) => {
          const next = [
            parsedAddress,
            ...prev.filter((a) => a.fullAddress !== parsedAddress.fullAddress),
          ].slice(0, 5);
          localStorage.setItem("savedAddresses", JSON.stringify(next));
          return next;
        });
      } catch (error) {
        console.error("Ошибка адреса:", error);
      }
    }

    // Загружаем сохраненные адреса
    const storedSaved = localStorage.getItem("savedAddresses");
    if (storedSaved) {
      try {
        const parsed = JSON.parse(storedSaved);
        if (Array.isArray(parsed)) {
          setSavedAddresses(parsed);
        }
      } catch (error) {
        console.error("Ошибка чтения сохраненных адресов:", error);
      }
    }

    // Загружаем город
    const savedCity = localStorage.getItem("city");
    if (savedCity) {
      try {
        const parsedCity = JSON.parse(savedCity);
        setCity(parsedCity);

        // Если город есть, но адреса нет - показываем запрос адреса
        const savedAddr = localStorage.getItem("deliveryAddress");
        if (!savedAddr) {
          setShowAddressPrompt(true);
        }
      } catch (error) {
        console.error("Ошибка города:", error);
        // Если ошибка - используем значение по умолчанию
        const defaultCity = {
          id: 1,
          name: "Ташкент",
          coords: [41.2995, 69.2401],
        };
        setCity(defaultCity);
        setShowCityConfirm(true);
      }
    } else {
      // Если города нет - показываем подтверждение города
      const defaultCity = {
        id: 1,
        name: "Ташкент",
        coords: [41.2995, 69.2401],
      };
      setCity(defaultCity);
      setShowCityConfirm(true);
    }

    // Загружаем корзину
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (error) {
        console.error("Ошибка загрузки корзины:", error);
      }
    }
  }, []);

  // ✅ СОХРАНЕНИЕ корзины в localStorage
  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem("cart", JSON.stringify(cart));
    } else {
      localStorage.removeItem("cart");
    }
  }, [cart]);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const storedHistory = localStorage.getItem("orderHistory");
    if (storedHistory) {
      try {
        const parsed = JSON.parse(storedHistory);
        if (Array.isArray(parsed)) {
          setOrderHistory(parsed);
        }
      } catch (e) {
        console.warn("⚠️ Не удалось прочитать историю заказов", e);
      }
    }
  }, []);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!userData || (!userData.phone && !userData.telegram_id)) return;
      const history = await opencartAPI.getOrderHistory({
        phone: userData.phone,
        telegram_id: userData.telegram_id,
      });
      if (Array.isArray(history) && history.length > 0) {
        setOrderHistory(history);
        localStorage.setItem(
          "orderHistory",
          JSON.stringify(history.slice(0, 10))
        );
      }
    };
    fetchHistory();
  }, [userData]);

  // ✅ ОБРАБОТЧИК: Город выбран в CitySelection
  const handleCitySelected = (selectedCity) => {
    setCity(selectedCity);
    localStorage.setItem("city", JSON.stringify(selectedCity));
    setShowCityModal(false);

    // Если выбираем для АДРЕСА - сразу открываем карту
    if (selectingCityForAddress) {
      setSelectingCityForAddress(false);
      setShowMapPicker(true);
    } else {
      // Иначе показываем подтверждение
      setShowCityConfirm(true);
    }
  };

  // ✅ ОБРАБОТЧИК: Город подтвержден (кнопка "Да, верно")
  const handleCityConfirm = () => {
    localStorage.setItem("city", JSON.stringify(city));
    setShowCityConfirm(false);

    // Показываем запрос выбрать адрес
    if (!deliveryAddress) {
      setShowAddressPrompt(true);
    }
  };

  // ✅ ОБРАБОТЧИК: Запрос на изменение города (кнопка "Нет, другой")
  const handleCityChangeRequest = () => {
    setShowCityConfirm(false);
    setShowCityModal(true);
  };

  // ✅ ОБРАБОТЧИК: Телефон пользователя отправлен
  const handlePhoneSubmitted = (user) => {
    setUserData(user);
    localStorage.setItem("userData", JSON.stringify(user));
    setShowPhoneModal(false);
  };

  // ✅ ОБРАБОТЧИК: Адрес выбран
  const handleAddressSelected = (address) => {
    localStorage.setItem("deliveryAddress", JSON.stringify(address));
    setDeliveryAddress(address);
    setShowAddressModal(false);
    setShowAddressFormModal(false);
    setShowAddressPrompt(false);
    upsertSavedAddress(address);
  };

  // ✅ ОБРАБОТЧИК: Кнопка "Выбрать адрес" в AddressPrompt
  const startNewAddressFlow = () => {
    setShowAddressPrompt(false);
    setSelectingCityForAddress(true); // Флаг: выбираем город для адреса
    setShowCityModal(true); // Открываем список городов/областей
    setShowSavedAddressesModal(false);
  };

  const openManualAddressForm = () => {
    setShowSavedAddressesModal(false);
    setShowAddressPrompt(false);
    setShowAddressFormModal(true);
  };

  const changeAddress = () => {
    setShowAddressPrompt(false);
    setShowSavedAddressesModal(true);
  };

  // ✅ ОБРАБОТЧИК: Адрес сохранён из формы
  const handleSaveAddressForm = (addressData) => {
    const formattedAddress = {
      fullAddress: addressData.fullAddress,
      street: addressData.street,
      house: addressData.house,
      entrance: addressData.entrance,
      floor: addressData.floor,
      apartment: addressData.apartment,
      comment: addressData.comment,
      coordinates: addressData.coordinates,
    };

    localStorage.setItem("deliveryAddress", JSON.stringify(formattedAddress));
    setDeliveryAddress(formattedAddress);
    upsertSavedAddress(formattedAddress);
    setShowAddressFormModal(false);
    setShowAddressPrompt(false);
  };

  // ✅ ОБРАБОТЧИК: Профиль открыт
  const handleProfileClick = () => {
    setShowProfile(true);
  };

  // ✅ ОБРАБОТЧИК: Профиль сохранён
  const handleProfileSave = (newData) => {
    const updatedUser = { ...userData, ...newData };
    setUserData(updatedUser);
    localStorage.setItem("userData", JSON.stringify(updatedUser));
    setShowProfile(false);
  };

  // ✅ ОБРАБОТЧИК: Карта - выбрана локация
  const handleMapConfirm = (mapData) => {
    setMapAddress({
      address: mapData.address,
      coordinates: mapData.coordinates, // Сохраняем координаты
    });
    setShowMapPicker(false);
    setShowAddressDetails(true);
  };

  // ✅ ОБРАБОТЧИК: Карта - отмена
  const handleMapCancel = () => {
    setShowMapPicker(false);
  };

  // ✅ ОБРАБОТЧИК: Детали адреса - сохранено
  const handleAddressDetailsConfirm = (addressData) => {
    const fullAddress = {
      fullAddress: addressData.fullAddress,
      entrance: addressData.entrance,
      floor: addressData.floor,
      apartment: addressData.apartment,
      comment: addressData.comment,
      coordinates: mapAddress?.coordinates || null, // Сохраняем координаты
    };
    localStorage.setItem("deliveryAddress", JSON.stringify(fullAddress));
    setDeliveryAddress(fullAddress);
    upsertSavedAddress(fullAddress);
    setShowAddressDetails(false);
    setMapAddress(null);
    // Показываем запрос телефона если его еще нет
    if (!userData) {
      setShowAddressPrompt(false);
    }
  };

  // ✅ ОБРАБОТЧИК: Детали адреса - вернуться на карту
  const handleAddressDetailsBack = () => {
    setShowAddressDetails(false);
    setShowMapPicker(true);
  };

  const handleSelectSavedAddress = (address) => {
    localStorage.setItem("deliveryAddress", JSON.stringify(address));
    setDeliveryAddress(address);
    setShowSavedAddressesModal(false);
    setShowAddressPrompt(false);
  };

  const handleCloseSavedAddresses = () => {
    setShowSavedAddressesModal(false);
  };

  const repeatOrder = (order) => {
    if (!order || !Array.isArray(order.items)) return;
    setCart(order.items);
    localStorage.setItem("cart", JSON.stringify(order.items));
    setShowCart(true);
    logEvent("repeat_order", { orderId: order.id, items: order.items.length });
  };

  // ✅ ФУНКЦИЯ: Загрузка товаров по категории (единый сервис)
  const loadProductsByCategory = async (categoryId, categoryName = "") => {
    setLoading(true);
    setSelectedCategory(categoryId);
    setSelectedCategoryName(categoryName || "");
    try {
      console.log("📦 Загружаем товары категории:", categoryId, categoryName);
      const productsData = await opencartAPI.getAllProducts(categoryId);
      setProducts(productsData);
    } catch (error) {
      console.error("❌ Ошибка загрузки товаров:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // ✅ ФУНКЦИЯ: Поиск товаров (единый сервис)
  const loadProductsBySearch = async (query) => {
    const q = (query || "").trim();

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (q.length < 2) {
      setSelectedCategory(null);
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSelectedCategory("search");

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        console.log("🔎 Поиск товаров:", q);
        const results = await opencartAPI.searchProducts(q);
        setProducts(Array.isArray(results) ? results : []);
        logEvent("search", { query: q, results: results?.length || 0 });
      } catch (error) {
        console.error("❌ Ошибка поиска товаров:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }, 250);
  };

  // ✅ ФУНКЦИЯ: Вернуться к категориям
  const backToCategories = () => {
    setSelectedCategory(null);
    setProducts([]);
    setSelectedCategoryName("");
  };

  // ✅ ФУНКЦИЯ: Открыть модальное окно товара
  const openProductModal = async (product) => {
    const productId = product.product_id || product.id;
    try {
      const fullProduct = await opencartAPI.getProduct(productId);
      setSelectedProduct(fullProduct || product);
      setProductQuantity(1);
      logEvent("open_product", { productId });
    } catch (error) {
      console.error("Ошибка загрузки товара:", error);
      setSelectedProduct(product);
      setProductQuantity(1);
    }
  };

  // ✅ ФУНКЦИЯ: Закрыть модальное окно товара
  const closeProductModal = () => {
    setSelectedProduct(null);
    setProductQuantity(1);
  };

  // ✅ ФУНКЦИЯ: Добавить товар из модального окна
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
    logEvent("add_to_cart", { source: "modal", productId });
    closeProductModal();
  };

  // ✅ ФУНКЦИЯ: Быстрое добавление в корзину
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
    logEvent("add_to_cart", { source: "list", productId });
  };

  // ✅ ФУНКЦИЯ: Обновить количество товара в корзине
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

  // ✅ ФУНКЦИЯ: Удалить товар из корзины
  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => (item.product_id || item.id) !== productId));
  };

  // ✅ ВЫЧИСЛЕНИЯ: Сумма и количество
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + parseFloat(item.price) * item.quantity,
    0
  );

  // ✅ ФУНКЦИЯ: Оформление заказа
  const checkout = async () => {
    if (cart.length === 0) return;

    // Проверка адреса только для доставки
    if (deliveryMethod === "Доставка" && !deliveryAddress) {
      alert("Пожалуйста, укажите адрес доставки");
      setShowAddressFormModal(true);
      return;
    }

    if (!userData?.phone) {
      setShowPhoneModal(true);
      return;
    }

    // Получаем координаты
    let coordinates = null;
    if (deliveryMethod === "Доставка") {
      // Проверяем есть ли координаты в адресе
      if (
        deliveryAddress?.coordinates &&
        Array.isArray(deliveryAddress.coordinates)
      ) {
        coordinates = deliveryAddress.coordinates;
        console.log("✅ Используем координаты из адреса:", coordinates);
      } else if (deliveryAddress) {
        // Пытаемся получить координаты через геокодирование
        const addressText =
          deliveryAddress.fullAddress || deliveryAddress.main || "";
        if (addressText) {
          try {
            console.log("🔍 Получаю координаты для:", addressText);
            const response = await fetch(
              `https://geocode-maps.yandex.ru/1.x/?apikey=55158d83-46f7-4973-b2af-a2dd964a63f4&geocode=${encodeURIComponent(
                addressText
              )}&format=json`
            );
            const data = await response.json();
            const geoObject =
              data.response.GeoObjectCollection.featureMember[0]?.GeoObject;
            if (geoObject) {
              const pos = geoObject.Point.pos.split(" ");
              coordinates = [parseFloat(pos[1]), parseFloat(pos[0])];
              console.log("✅ Координаты получены:", coordinates);
            }
          } catch (error) {
            console.error("❌ Ошибка геокодирования:", error);
          }
        }
      }
    }

    const orderData = {
      products: cart.map((item) => ({
        id: item.id || item.product_id,
        name: item.name,
        price: parseFloat(item.price),
        quantity: item.quantity,
      })),
      total: parseFloat(totalPrice.toFixed(0)),
      address: deliveryMethod === "Доставка" ? deliveryAddress : null,
      deliveryMethod: deliveryMethod,
      paymentMethod: paymentMethod,
      deliverySlot,
      coordinates: coordinates,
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

    // Отправляем на сервер (сохранение в OpenCart + Telegram)
    axios
      .post(ORDER_URL, orderData, {
        headers: { "Content-Type": "application/json" },
      })
      .then((response) => {
        const orderNumber = response.data.order_id || "N/A";
        console.log("✅ Заказ создан:", orderNumber);

        // Показываем успех клиенту
        alert(
          `✅ Заказ #${orderNumber} оформлен!\n\nМы начали обработку вашего заказа.\nОжидайте подтверждения в Telegram! 🎉`
        );

        logEvent("checkout_success", {
          orderId: orderNumber,
          total: parseFloat(totalPrice.toFixed(0)),
          items: cart.length,
          deliveryMethod,
          paymentMethod,
          deliverySlot,
        });

        // Сохраняем заказ в локальную историю (для повторов)
        const historyEntry = {
          id: orderNumber,
          total: parseFloat(totalPrice.toFixed(0)),
          items: cart,
          deliveryMethod,
          paymentMethod,
          deliverySlot,
          createdAt: Date.now(),
        };
        setOrderHistory((prev) => {
          const next = [historyEntry, ...prev].slice(0, 5);
          localStorage.setItem("orderHistory", JSON.stringify(next));
          return next;
        });

        // Не блокируем поток: уведомляем Telegram (админ + клиент, если есть telegram_id)
        telegram.notifyOrder({
          orderId: orderNumber,
          total: parseFloat(totalPrice.toFixed(0)),
          items: orderData.products,
          itemsCount: orderData.products.length,
          address: deliveryMethod === "Доставка" ? deliveryAddress : null,
          coordinates: coordinates || deliveryAddress?.coordinates || null,
          payment: paymentMethod,
          slot: getSlotLabel(deliverySlot),
          deliveryMethod,
          customer: orderData.customer,
          comment: deliveryAddress?.comment || "",
        });

        // Фолбэк: шлём в CRM вебхук напрямую (полезно, если заказ оформлен вне Telegram Mini App)
        sendOrderToWebhook({
          orderId: orderNumber,
          total: parseFloat(totalPrice.toFixed(0)),
          items: orderData.products,
          paymentMethod,
          deliveryMethod,
          address: deliveryMethod === "Доставка" ? deliveryAddress : null,
          comment: deliveryAddress?.comment || "",
          phone: orderData.customer?.phone || "",
          customer: orderData.customer,
          currency: "UZS",
        });

        // Очищаем корзину
        setCart([]);
        setShowCart(false);
        localStorage.removeItem("cart");
      })
      .catch((error) => {
        console.error("❌ Ошибка оформления заказа:", error);
        alert("Ошибка: " + (error.response?.data?.error || error.message));
      });
  };

  // ✅ ФУНКЦИЯ: Получить количество товара в корзине
  const getCartQuantity = (productId) => {
    const item = cart.find(
      (item) => (item.product_id || item.id) === productId
    );
    return item ? item.quantity : 0;
  };

  if (showSavedAddressesModal) {
    return (
      <div className="saved-addresses-overlay">
        <div className="saved-addresses-modal">
          <div className="saved-addresses-header">
            <h3>Ваши адреса</h3>
            <button className="saved-close" onClick={handleCloseSavedAddresses}>
              ✕
            </button>
          </div>

          <div className="saved-addresses-list">
            {savedAddresses.map((addr, index) => (
              <button
                key={index}
                className="saved-address-card"
                onClick={() => handleSelectSavedAddress(addr)}
              >
                <div className="saved-address-main">
                  {addr.fullAddress ||
                    `${addr.street || ""} ${addr.house || ""}`.trim()}
                </div>
                <div className="saved-address-meta">
                  {[
                    addr.apartment && `кв. ${addr.apartment}`,
                    addr.entrance && `под. ${addr.entrance}`,
                    addr.floor && `${addr.floor} эт.`,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "Доставка"}
                </div>
              </button>
            ))}
            {savedAddresses.length === 0 && (
              <div className="saved-address-empty">Нет сохраненных адресов</div>
            )}
          </div>

          <div className="saved-addresses-actions">
            <button className="saved-new" onClick={startNewAddressFlow}>
              Добавить новый адрес
            </button>
            <button className="saved-cancel" onClick={openManualAddressForm}>
              Ввести вручную
            </button>
            <button
              className="saved-cancel"
              onClick={handleCloseSavedAddresses}
            >
              Отмена
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ ЭКРАН 2: Выбор города
  if (showCityModal) {
    return (
      <CitySelection onCitySelected={handleCitySelected} currentCity={city} />
    );
  }

  // ✅ ЭКРАН 3: Выбор адреса
  if (showAddressModal) {
    return <AddressSelection onAddressSelected={handleAddressSelected} />;
  }

  // ✅ ОСНОВНОЙ ЭКРАН
  return (
    <div className="app-wrapper">
      <div className="app-container">
        {/* ✅ ШАПКА: Подтверждение города или адреса */}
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
                focusSearch={focusCategoriesSearch}
                onFocusHandled={() => setFocusCategoriesSearch(false)}
              />
            ) : (
              <div className="products-container-fixed">
                <div className="category-header">
                  <button
                    className="cat-back"
                    onClick={backToCategories}
                    aria-label="Назад"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        d="M15 18L9 12L15 6"
                        stroke="#222"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <div className="cat-title">
                    {selectedCategoryName ||
                      (selectedCategory === "search"
                        ? "Результаты поиска"
                        : "Категория")}
                  </div>
                  <button
                    className="cat-search"
                    onClick={() => {
                      // Перейти к списку категорий и открыть поле поиска
                      setSelectedCategory(null);
                      setProducts([]);
                      setSelectedCategoryName("");
                      setFocusCategoriesSearch(true);
                    }}
                    aria-label="Поиск"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        d="M21 21L16.65 16.65"
                        stroke="#666"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="11"
                        cy="11"
                        r="6.2"
                        stroke="#666"
                        strokeWidth="1.6"
                      />
                    </svg>
                  </button>
                </div>
                {loading ? (
                  <div className="loading">
                    <SkeletonGrid count={8} />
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
              <button
                className="history-button"
                onClick={() => setShowHistoryModal(true)}
              >
                История
              </button>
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
                {orderHistory.length > 0 && (
                  <div className="recent-orders">
                    <div className="section-title">Последние заказы</div>
                    <div className="recent-orders-list">
                      {orderHistory.map((order) => (
                        <div key={order.id} className="recent-order-card">
                          <div className="recent-order-header">
                            <span>#{order.id}</span>
                            <span className="recent-order-total">
                              {order.total.toFixed(0)} сум
                            </span>
                          </div>
                          <div className="recent-order-meta">
                            {order.items.length} товар(ов) •{" "}
                            {order.deliveryMethod}
                          </div>
                          <button
                            className="repeat-button"
                            onClick={() => repeatOrder(order)}
                          >
                            Повторить заказ
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                  {cart.length > 0 && (
                    <div className="cart-summary-items">
                      {cart.map((item) => (
                        <div
                          key={item.product_id || item.id}
                          className="cart-summary-item"
                        >
                          <div className="cart-summary-name">{item.name}</div>
                          <div className="cart-summary-meta">
                            x{item.quantity} •{" "}
                            {parseFloat(item.price).toFixed(0)} сум
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Выбор способа доставки */}
                  <div className="delivery-payment-section">
                    <div className="section-title">🚚 Способ доставки</div>
                    <div className="option-buttons">
                      <button
                        className={`option-btn ${
                          deliveryMethod === "Доставка" ? "active" : ""
                        }`}
                        onClick={() => setDeliveryMethod("Доставка")}
                      >
                        🚚 Доставка
                      </button>
                      <button
                        className={`option-btn ${
                          deliveryMethod === "Самовывоз" ? "active" : ""
                        }`}
                        onClick={() => setDeliveryMethod("Самовывоз")}
                      >
                        🏪 Самовывоз
                      </button>
                    </div>
                  </div>

                  <div className="delivery-payment-section">
                    <div className="section-title">⏱️ Время доставки</div>
                    <div className="option-buttons column">
                      {deliverySlots.map((slot) => (
                        <button
                          key={slot.id}
                          className={`option-btn full-width ${
                            deliverySlot === slot.id ? "active" : ""
                          }`}
                          onClick={() => setDeliverySlot(slot.id)}
                        >
                          <div className="option-line">
                            <span>{slot.label}</span>
                            <span className="option-note">{slot.note}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Выбор способа оплаты */}
                  <div className="delivery-payment-section">
                    <div className="section-title">💳 Способ оплаты</div>
                    <div className="option-buttons">
                      <button
                        className={`option-btn ${
                          paymentMethod === "Наличные" ? "active" : ""
                        }`}
                        onClick={() => setPaymentMethod("Наличные")}
                      >
                        💵 Наличные
                      </button>
                      <button
                        className={`option-btn ${
                          paymentMethod === "Карта" ? "active" : ""
                        }`}
                        onClick={() => setPaymentMethod("Карта")}
                      >
                        💳 Карта
                      </button>
                    </div>
                  </div>

                  <div className="price-breakdown">
                    <div className="price-row">
                      <span className="price-label">Товары ({totalItems})</span>
                      <span className="price-value">
                        {totalPrice.toFixed(0)} сум
                      </span>
                    </div>
                    <div className="price-row">
                      <span className="price-label">Доставка</span>
                      <span className="price-value discount">
                        {deliveryMethod === "Доставка" ? "Бесплатно" : "—"}
                      </span>
                    </div>
                    <div className="price-row subtle">
                      <span className="price-label">Оценка времени</span>
                      <span className="price-value">
                        {deliverySlots.find((s) => s.id === deliverySlot)
                          ?.note || ""}
                      </span>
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

        {showMapPicker && (
          <Suspense
            fallback={
              <div className="map-loading-fallback" style={{ padding: 24 }}>
                Загрузка карты...
              </div>
            }
          >
            <LocationPicker
              onConfirm={handleMapConfirm}
              onCancel={handleMapCancel}
            />
          </Suspense>
        )}

        {showAddressDetails && (
          <AddressDetails
            mapAddress={mapAddress}
            onConfirm={handleAddressDetailsConfirm}
            onBack={handleAddressDetailsBack}
          />
        )}

        {showHistoryModal && (
          <OrderHistory
            orders={orderHistory}
            onRepeat={repeatOrder}
            onClose={() => setShowHistoryModal(false)}
          />
        )}

        {showPhoneModal && (
          <div
            className="modal-overlay"
            onClick={() => setShowPhoneModal(false)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              <PhoneRequest onPhoneSubmitted={handlePhoneSubmitted} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
