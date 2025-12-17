import axios from "axios";

// Простая централизованная обработка ошибок для axios — логируем и пробрасываем дальше
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    try {
      console.error(
        "HTTP Error:",
        error?.response?.status,
        error?.response?.data || error.message
      );
    } catch (e) {
      // ignore logging failures
    }
    return Promise.reject(error);
  }
);

// ✅ ИСПРАВЛЕНО: API_BASE_URL теперь использует .env
const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  "https://www.globalfood.uz/api/products.php";

// Поиск: по умолчанию бьём в search.php, если не задано иное
const SEARCH_BASE_URL =
  process.env.REACT_APP_API_SEARCH_URL ||
  "https://www.globalfood.uz/api/search.php";

const ORDER_HISTORY_URL =
  process.env.REACT_APP_ORDER_HISTORY_URL ||
  "https://www.globalfood.uz/api/order_history.php";

const normalizeProduct = (product = {}) => {
  const priceNumber = parseFloat(product.price || product.cost || 0) || 0;
  const productId = product.product_id || product.id;
  return {
    ...product,
    product_id: productId,
    id: productId,
    price: priceNumber,
    image: product.image || "https://via.placeholder.com/300",
    unit: product.unit || "шт",
    name: product.name || "Без названия",
  };
};

const normalizeOrderHistoryItem = (order = {}) => {
  const id =
    order.id ||
    order.order_id ||
    order.orderId ||
    order.number ||
    order.external_id ||
    `tmp-${Math.random().toString(36).slice(2, 8)}`;

  const rawItems = Array.isArray(order.items)
    ? order.items
    : Array.isArray(order.products)
    ? order.products
    : [];

  const items = rawItems.map((item) => {
    const normalized = normalizeProduct(item);
    const quantity =
      parseInt(item.quantity || item.qty || item.count || 1, 10) || 1;
    return { ...normalized, quantity };
  });

  const total =
    parseFloat(
      order.total ||
        order.total_sum ||
        order.amount ||
        order.grand_total ||
        order.price ||
        0
    ) || 0;

  const deliveryMethod =
    order.deliveryMethod ||
    order.delivery_type ||
    order.shipping_method ||
    "Доставка";

  const createdAt =
    order.createdAt || order.date || order.created_at || order.time || null;

  return {
    ...order,
    id,
    items,
    total,
    deliveryMethod,
    createdAt,
  };
};

/**
 * RastaOnline API сервис
 * Использует axios для HTTP запросов
 */
export const opencartAPI = {
  /**
   * Получить все товары по категории или поиску
   * @param {number} categoryId - ID категории (опционально)
   * @param {string} search - поисковый запрос (опционально)
   * @returns {Promise<Array>} Массив товаров
   */
  getAllProducts: async (categoryId = null, search = "") => {
    try {
      // Если передан поисковый запрос — используем SEARCH_BASE_URL
      if (search && String(search).trim().length > 0) {
        const q = String(search).trim();
        const response = await axios.get(
          `${SEARCH_BASE_URL}?q=${encodeURIComponent(q)}`
        );
        const items = Array.isArray(response.data)
          ? response.data
          : response.data?.results || response.data?.products || [];

        return items.map(normalizeProduct);
      }

      const params = {};
      if (categoryId) {
        params.category_id = categoryId;
      }

      const response = await axios.get(API_BASE_URL, { params });
      const products = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];

      if (!Array.isArray(products)) {
        console.error("❌ Ошибка: API вернул не массив", response.data);
        return [];
      }

      return products.map(normalizeProduct);
    } catch (error) {
      console.error("❌ Ошибка загрузки товаров:", error);
      return [];
    }
  },

  /**
   * Получить все категории
   * @returns {Promise<Array>} Массив категорий
   */
  getCategories: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}?action=categories`);

      if (!Array.isArray(response.data)) {
        console.error("❌ Ошибка: Категории не являются массивом");
        return [];
      }

      return response.data;
    } catch (error) {
      console.error("❌ Ошибка загрузки категорий:", error);
      return [];
    }
  },

  /**
   * Получить один товар по ID
   * @param {number} productId - ID товара
   * @returns {Promise<Object|null>} Объект товара или null
   */
  getProduct: async (productId) => {
    try {
      if (!productId) {
        console.warn("⚠️ ID товара не указан");
        return null;
      }

      const response = await axios.get(
        `${API_BASE_URL}?action=product&id=${productId}`
      );

      if (!response.data) {
        console.warn(`⚠️ Товар с ID ${productId} не найден`);
        return null;
      }

      return normalizeProduct(response.data);
    } catch (error) {
      console.error(`❌ Ошибка загрузки товара ${productId}:`, error);
      return null;
    }
  },

  /**
   * Поиск товаров по названию
   * @param {string} query - поисковый запрос
   * @returns {Promise<Array>} Массив найденных товаров
   */
  searchProducts: async (query) => {
    try {
      if (!query || query.trim().length < 2) {
        return [];
      }

      const q = encodeURIComponent(query.trim());

      // API на бэке принимает ?q= (см. предоставленный PHP). Держим запасные варианты.
      const response = await axios.get(`${SEARCH_BASE_URL}?q=${q}`);
      const data = response.data;

      const items = Array.isArray(data)
        ? data
        : data?.results && Array.isArray(data.results)
        ? data.results
        : data?.products && Array.isArray(data.products)
        ? data.products
        : [];

      return items.map(normalizeProduct);
    } catch (error) {
      console.error("❌ Ошибка поиска товаров:", error);
      return [];
    }
  },

  /**
   * Получить подкатегории
   * @param {number} parentCategoryId - ID родительской категории
   * @returns {Promise<Array>} Массив подкатегорий
   */
  getSubcategories: async (parentCategoryId) => {
    try {
      if (!parentCategoryId) {
        return [];
      }

      const response = await axios.get(
        `${API_BASE_URL}?action=subcategories&parent_id=${parentCategoryId}`
      );

      if (!Array.isArray(response.data)) {
        return [];
      }

      return response.data;
    } catch (error) {
      console.error(`❌ Ошибка загрузки подкатегорий:`, error);
      return [];
    }
  },

  /**
   * Получить баннеры
   * @returns {Promise<Array>} Массив баннеров
   */
  getBanners: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}?action=banners`);

      if (!Array.isArray(response.data)) {
        return [];
      }

      return response.data;
    } catch (error) {
      console.error("❌ Ошибка загрузки баннеров:", error);
      return [];
    }
  },

  /**
   * Получить промо-баннеры
   * @returns {Promise<Array>} Массив промо-баннеров
   */
  getPromoBanners: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}?action=promo_banners`);

      if (!Array.isArray(response.data)) {
        return [];
      }

      return response.data;
    } catch (error) {
      console.error("❌ Ошибка загрузки промо-баннеров:", error);
      return [];
    }
  },

  /**
   * Получить историю заказов по идентификатору (телефон / telegram_id)
   * @param {Object} identifier
   * @param {string} identifier.phone
   * @param {string|number} identifier.telegram_id
   * @returns {Promise<Array>} Массив заказов
   */
  getOrderHistory: async (identifier = {}) => {
    const params = {};
    if (identifier.phone) params.phone = identifier.phone;
    if (identifier.telegram_id) params.telegram_id = identifier.telegram_id;

    if (Object.keys(params).length === 0) {
      return [];
    }

    try {
      const response = await axios.get(ORDER_HISTORY_URL, { params });
      const data = response.data;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.orders)
        ? data.orders
        : [];

      return list.map((order) => normalizeOrderHistoryItem(order));
    } catch (error) {
      console.error("❌ Ошибка загрузки истории заказов:", error);
      return [];
    }
  },
};

export default opencartAPI;
