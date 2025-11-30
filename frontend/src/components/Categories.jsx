import React, { useState, useEffect } from "react";
import opencartAPI from "../services/api";
import "./Categories.css";

function Categories({ selectedCategory, onSelectCategory }) {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    opencartAPI.getCategories().then((data) => {
      setCategories(data);
    });
  }, []);

  return (
    <div className="categories">
      <div className="categories-scroll">
        {categories.map((category) => (
          <button
            key={category.id}
            className={`category-btn ${
              selectedCategory === category.id ? "active" : ""
            }`}
            onClick={() => onSelectCategory(category.id)}
          >
            <span className="category-icon">{category.icon}</span>
            <span className="category-name">{category.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default Categories;
