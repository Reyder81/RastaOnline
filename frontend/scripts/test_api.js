const axios = require("axios");

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  "https://www.globalfood.uz/api/products.php";

async function test(query, categoryId) {
  try {
    const params = {};
    if (categoryId) params.category_id = categoryId;
    if (query) params.q = query;

    const url = API_BASE_URL;
    console.log("Requesting:", url, "params=", params);
    const res = await axios.get(url, { params, timeout: 10000 });
    console.log("Status:", res.status);
    console.log("Response type:", typeof res.data);
    if (Array.isArray(res.data)) {
      console.log("Items count:", res.data.length);
    } else {
      console.log("Data preview:", JSON.stringify(res.data).slice(0, 500));
    }
  } catch (e) {
    console.error("Request failed:", e.message);
    if (e.response) {
      console.error("Status:", e.response.status);
      console.error(
        "Body preview:",
        JSON.stringify(e.response.data).slice(0, 500)
      );
    }
  }
}

(async () => {
  await test("шаурма");
  await test("молоко");
  await test("", 1);
})();
