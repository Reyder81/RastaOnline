import axios from "axios";

const API_BASE_URL = "https://www.globalfood.uz/api/products.php";

export const opencartAPI = {
  getAllProducts: async (categoryId = null, search = "") => {
    try {
      const params = {};
      if (categoryId) {
        params.category_id = categoryId;
      }

      const response = await axios.get(API_BASE_URL, { params });
      let products = response.data;

      if (!Array.isArray(products)) {
        return [];
      }

      if (search) {
        products = products.filter((p) =>
          p.name.toLowerCase().includes(search.toLowerCase())
        );
      }

      return products;
    } catch (error) {
      console.error("Ошибка загрузки товаров:", error);
      return [];
    }
  },

  getCategories: async () => {
    try {
      const response = await axios.get(API_BASE_URL, {
        params: { action: "categories" },
      });
      return response.data;
    } catch (error) {
      console.error("Ошибка загрузки категорий:", error);
      return [];
    }
  },

  getProduct: async (productId) => {
    try {
      const response = await axios.get(API_BASE_URL, {
        params: { action: "product", id: productId },
      });
      return response.data;
    } catch (error) {
      console.error("Ошибка загрузки товара:", error);
      return null;
    }
  },
};

export default opencartAPI;
