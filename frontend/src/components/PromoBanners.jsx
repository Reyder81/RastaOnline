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
    <div
      className="promo-banner-section"
      style={{
        position: "relative",
        paddingTop: "60px",
        paddingLeft: "16px",
        paddingRight: "16px",
        paddingBottom: "12px",
        background: "#f2f2f2",
        zIndex: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          overflowX: "auto",
          scrollBehavior: "smooth",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          gap: "12px",
          width: "100%",
        }}
      >
        {images.map((img, idx) => (
          <a
            key={idx}
            href={img.link || "#"}
            style={{
              flexShrink: 0,
              width: "calc(100vw - 32px)",
              height: 0,
              paddingBottom: "56.25%",
              position: "relative",
              overflow: "hidden",
              background: "#f8f8f8",
              borderRadius: "12px",
              textDecoration: "none",
              display: "block",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
            }}
          >
            <img
              src={img.url}
              alt={img.title || "Promo"}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </a>
        ))}
      </div>
    </div>
  );
}

export default PromoBanners;
