import React, { useEffect, useState } from "react";
import axios from "axios";
import "./PromoBanners.css";

function PromoBanners() {
  const [images, setImages] = useState([]);

  useEffect(() => {
    console.log("🔵 PromoBanners: начинаем загрузку...");

    axios
      .get("https://www.globalfood.uz/api/promo-banners.php")
      .then((res) => {
        console.log("🟢 PromoBanners: ответ получен:", res.data);

        let data = res.data;

        // Если пришла строка - парсим JSON
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
            console.log("🔄 PromoBanners: распарсили JSON:", data);
          } catch (e) {
            console.error("❌ PromoBanners: ошибка парсинга JSON:", e);
            return;
          }
        }

        if (Array.isArray(data) && data.length > 0) {
          const allImages = data.flatMap((b) => b.images || []);
          console.log("✅ PromoBanners: картинок найдено:", allImages.length);
          setImages(allImages);
        } else {
          console.log("⚠️ PromoBanners: данные пустые или неверный формат");
        }
      })
      .catch((err) => {
        console.error("❌ PromoBanners: ошибка загрузки:", err);
      });
  }, []);

  console.log("🔷 PromoBanners: рендер, images.length =", images.length);

  if (images.length === 0) {
    return null;
  }

  return (
    <div className="promo-banner-section">
      <div className="promo-banners-carousel">
        {images.map((img, idx) => (
          <a key={idx} href={img.link || "#"} className="promo-banner-slide">
            <img
              src={img.url}
              alt={img.title || "Promo"}
              className="promo-banner-image"
            />
          </a>
        ))}
      </div>
    </div>
  );
}

export default PromoBanners;
