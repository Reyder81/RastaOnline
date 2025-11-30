import React, { useState, useEffect } from "react";
import ProductCard from "./ProductCard";
import opencartAPI from "../services/api";
import "./ProductList.css";

function ProductList({ categoryId, searchQuery, onAddToCart, onOpenModal }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    opencartAPI
      .getAllProducts(categoryId, searchQuery)
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Ошибка:", error);
        setProducts([]);
        setLoading(false);
      });
  }, [categoryId, searchQuery]);

  if (loading) {
    return (
      <div className="loader">
        <div className="spinner"></div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔍</div>
        <h3>Товары не найдены</h3>
        <p>Попробуйте изменить параметры поиска</p>
      </div>
    );
  }

  return (
    <div className="product-list">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={onAddToCart}
          onOpenModal={onOpenModal}
        />
      ))}
    </div>
  );
}

export default ProductList;
