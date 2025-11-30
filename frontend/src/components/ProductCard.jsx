import React, { useState } from "react";
import "./ProductCard.css";

function ProductCard({ product, onAddToCart, onOpenModal }) {
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    setIsAdding(true);
    onAddToCart(product);
    setTimeout(() => setIsAdding(false), 600);
  };

  return (
    <div className="product-card" onClick={() => onOpenModal(product.id)}>
      <div className="product-image-container">
        <img src={product.image} alt={product.name} className="product-image" />
      </div>

      <div className="product-info">
        <h3 className="product-name">{product.name}</h3>

        <div className="product-footer">
          <div className="product-price-container">
            <span className="product-price">
              {product.price.toLocaleString("ru-RU")}
            </span>
            <span className="product-currency">сум</span>
            <span className="product-unit">/{product.unit}</span>
          </div>

          <button
            className={`add-to-cart-btn ${isAdding ? "adding" : ""}`}
            onClick={handleAddToCart}
          >
            {isAdding ? "✓" : "+"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
