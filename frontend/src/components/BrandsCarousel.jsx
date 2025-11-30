import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./BrandsCarousel.css";

function BrandsCarousel() {
  const [brands, setBrands] = useState([]);
  const scrollRef = useRef(null);
  const animationRef = useRef(null);
  const isPausedRef = useRef(false);

  useEffect(() => {
    axios
      .get("https://www.globalfood.uz/api/brands.php")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setBrands(res.data);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    if (brands.length === 0 || !scrollRef.current) return;

    let scrollPosition = 0;

    const animate = () => {
      if (!isPausedRef.current && scrollRef.current) {
        scrollPosition += 0.5;

        const maxScroll = scrollRef.current.scrollWidth / 3;

        if (scrollPosition >= maxScroll) {
          scrollPosition = 0;
          scrollRef.current.scrollLeft = 0;
        }

        scrollRef.current.scrollLeft = scrollPosition;
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    const handleMouseEnter = () => {
      isPausedRef.current = true;
    };
    const handleMouseLeave = () => {
      isPausedRef.current = false;
    };
    const handleTouchStart = () => {
      isPausedRef.current = true;
    };
    const handleTouchEnd = () => {
      setTimeout(() => {
        isPausedRef.current = false;
      }, 2000);
    };

    const scroll = scrollRef.current;
    scroll.addEventListener("mouseenter", handleMouseEnter);
    scroll.addEventListener("mouseleave", handleMouseLeave);
    scroll.addEventListener("touchstart", handleTouchStart);
    scroll.addEventListener("touchend", handleTouchEnd);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      scroll.removeEventListener("mouseenter", handleMouseEnter);
      scroll.removeEventListener("mouseleave", handleMouseLeave);
      scroll.removeEventListener("touchstart", handleTouchStart);
      scroll.removeEventListener("touchend", handleTouchEnd);
    };
  }, [brands]);

  if (brands.length === 0) return null;

  const triplicatedBrands = [...brands, ...brands, ...brands];

  return (
    <div className="brands-carousel-container">
      <div ref={scrollRef} className="brands-carousel-track">
        {triplicatedBrands.map((brand, index) => (
          <div key={index} className="brand-card-compact">
            <div className="brand-image-wrapper-compact">
              <img
                src={brand.image}
                alt={brand.name}
                className="brand-image-compact"
                draggable="false"
                onError={(e) => {
                  e.target.style.opacity = "0.3";
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BrandsCarousel;
