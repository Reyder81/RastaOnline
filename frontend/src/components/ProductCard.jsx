import React, { useState } from "react";
import "./ProductCard.css";

function ProductCard({ product, onAddToCart, onOpenModal }) {
  const [isAdding, setIsAdding] = useState(false);
  const fallbackImage = "https://via.placeholder.com/300?text=No+Image";

  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = fallbackImage;
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    setIsAdding(true);
    onAddToCart(product);
    setTimeout(() => setIsAdding(false), 600);
  };

  return (
    <div className="product-card" onClick={() => onOpenModal(product.id)}>
      <div className="product-image-container">
        <img
          src={product.image || fallbackImage}
          alt={product.name}
          className="product-image"
          onError={handleImageError}
          loading="lazy"
        />
      </div>

      <div className="product-info">
        <h3 className="product-name">{product.name}</h3>

        <div className="product-footer">
          <div className="product-price-container">
            <div className="price-block">
              <span className="product-price">
                {product.price.toLocaleString("ru-RU")}
              </span>
              <span className="product-currency">&nbsp;сум</span>
            </div>
            <div className="unit-block">/{product.unit}</div>
          </div>

          <button
            className={`add-to-cart-btn ${isAdding ? "adding" : ""}`}
            onClick={handleAddToCart}
            aria-label={`Добавить ${product.name} в корзину`}
          >
            <span className="plus">{isAdding ? "✓" : "+"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
