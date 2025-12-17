import React, { useState, useEffect, useRef, useCallback } from "react";
import "./CategoriesSheet.css";
import BrandsCarousel from "./BrandsCarousel";
import opencartAPI from "../services/api";
import SkeletonGrid from "./SkeletonGrid";

function CategoriesSheet({
  onCategorySelect,
  onProductClick,
  cartItems = [],
  onAddToCart,
  onUpdateQuantity,
  focusSearch = false,
  onFocusHandled,
}) {
  const fallbackImage = "https://via.placeholder.com/300?text=No+Image";
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [recentQueries, setRecentQueries] = useState([]);

  const [sheetTranslate, setSheetTranslate] = useState(30);
  const [initialPositionSet, setInitialPositionSet] = useState(false);
  const [isHeaderFixed, setIsHeaderFixed] = useState(false);
  const [allowInternalScroll, setAllowInternalScroll] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const sheetRef = useRef(null);
  const contentRef = useRef(null);
  const searchInputRef = useRef(null);
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startTranslate = useRef(0);
  const bannerScrollRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const autoScrollInterval = useRef(null);
  const isManualScroll = useRef(false);

  // Рассчитываем начальную позицию сразу под промо-баннерами
  useEffect(() => {
    if (!initialPositionSet) {
      const timer = setTimeout(() => {
        const promoBanners = document.querySelector(".promo-banner-section");
        if (promoBanners) {
          const bannersHeight = promoBanners.offsetHeight;
          const windowHeight = window.innerHeight;
          const initialTranslate = ((bannersHeight - 10) / windowHeight) * 100;
          console.log(
            `🔍 Banners height: ${bannersHeight}px, Window: ${windowHeight}px, Translate: ${initialTranslate}%`
          );
          setSheetTranslate(initialTranslate);
          setInitialPositionSet(true);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [initialPositionSet]);

  // ✅ ИСПРАВЛЕНО: Добавлены зависимости
  const loadCategories = useCallback(() => {
    setLoading(true);
    opencartAPI
      .getCategories()
      .then(async (cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          const withSubs = await Promise.all(
            cats.map(async (parent) => {
              try {
                const subs = await opencartAPI.getSubcategories(parent.id);
                return { ...parent, subcategories: subs };
              } catch (error) {
                return { ...parent, subcategories: [] };
              }
            })
          );
          setCategories(withSubs);
        } else {
          setCategories([]);
        }
      })
      .catch((error) => {
        console.error("❌ Ошибка загрузки категорий:", error);
        setCategories([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // ✅ ИСПРАВЛЕНО: Добавлены зависимости
  const loadBanners = useCallback(() => {
    console.log("📦 Загрузка баннеров брендов...");
    opencartAPI
      .getBanners()
      .then((response) => {
        if (Array.isArray(response)) {
          const brandBanners = response.filter((banner) => {
            if (!banner.images || banner.images.length === 0) {
              return false;
            }
            if (banner.type === "promo" || banner.is_promo === true) {
              return false;
            }
            const hasPromoImage = banner.images.some((img) => {
              const url = (img.url || "").toLowerCase();
              return (
                url.includes("/promo-banners/") ||
                url.includes("/promo_banners/") ||
                url.includes("promo-banner") ||
                url.includes("promo_banner")
              );
            });
            if (hasPromoImage) {
              return false;
            }
            const hasPromoBannerId = banner.images.some((img) => {
              const url = (img.url || "").toLowerCase();
              return (
                url.includes("/banners/5377") ||
                url.includes("/banners/7063") ||
                url.includes("/banners/0c35")
              );
            });
            if (hasPromoBannerId) {
              return false;
            }
            return true;
          });
          console.log(
            `✅ Загружено баннеров брендов: ${brandBanners.length} из ${response.length}`
          );
          setBanners(brandBanners);
        } else {
          console.warn("⚠️ Неверный формат ответа banners");
          setBanners([]);
        }
      })
      .catch((error) => {
        console.error("❌ Ошибка загрузки баннеров:", error);
        setBanners([]);
      });
  }, []);

  // ✅ ИСПРАВЛЕНО: Добавлены loadCategories и loadBanners в зависимости
  useEffect(() => {
    loadCategories();
    loadBanners();
  }, [loadCategories, loadBanners]);

  useEffect(() => {
    if (banners.length > 0 && bannerScrollRef.current) {
      const scrollSpeed = 0.5;
      autoScrollInterval.current = setInterval(() => {
        if (!isManualScroll.current && bannerScrollRef.current) {
          const container = bannerScrollRef.current;
          const scrollWidth = container.scrollWidth;
          const clientWidth = container.clientWidth;
          const maxScroll = scrollWidth - clientWidth;
          if (container.scrollLeft >= maxScroll - 1) {
            container.scrollTo({ left: 0, behavior: "smooth" });
          } else {
            container.scrollLeft += scrollSpeed;
          }
        }
      }, 20);
      return () => {
        if (autoScrollInterval.current) {
          clearInterval(autoScrollInterval.current);
        }
      };
    }
  }, [banners]);

  const loadCategoryProducts = useCallback(async (categoryId) => {
    if (!categoryId) return;
    console.log(`📦 Загрузка товаров для категории: ${categoryId}`);
    setLoading(true);
    setProducts([]);
    try {
      const productsData = await opencartAPI.getAllProducts(categoryId);
      setProducts(productsData);
    } catch (error) {
      console.error("❌ Ошибка загрузки товаров:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const performSearch = useCallback(async (query) => {
    if (!query || query.trim().length < 2) {
      setProducts([]);
      setLoading(false);
      return;
    }
    console.log(`🔎 Поиск: "${query}"`);
    setLoading(true);
    try {
      const results = await opencartAPI.searchProducts(query);
      setProducts(results);
      setSearchSuggestions(results.slice(0, 5));
      if (results.length > 0) {
        setRecentQueries((prev) => {
          const normalized = query.trim();
          const next = [normalized, ...prev.filter((q) => q !== normalized)];
          const limited = next.slice(0, 6);
          localStorage.setItem("recentSearches", JSON.stringify(limited));
          return limited;
        });
      }
    } catch (error) {
      console.error("❌ Ошибка поиска:", error);
      setProducts([]);
      setSearchSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearchInput = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (query.trim().length === 0) {
      setProducts([]);
      setSearchSuggestions([]);
      setLoading(false);
      return;
    }
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(query);
    }, 300);
  };

  const handleSearchFocus = () => {
    setSearchFocused(true);
    setSheetTranslate(0);
  };

  const handleSearchBlur = () => {};

  const handleClearSearchClick = () => {
    setSearchQuery("");
    setProducts([]);
    setSearchSuggestions([]);
  };

  const handleBackClick = () => {
    setSearchQuery("");
    setProducts([]);
    setSearchSuggestions([]);
    setSearchFocused(false);
    setSelectedCategory(null);
    setSheetTranslate(5);
  };

  const handleSuggestionClick = (product) => {
    openProductModal(product);
  };

  const handleRecentClick = (query) => {
    setSearchQuery(query);
    performSearch(query);
  };

  const handleCategoryClick = (categoryId, categoryName = "") => {
    setSelectedCategory(categoryId);
    setSearchFocused(false);
    setSearchQuery("");
    setSheetTranslate(0);
    loadCategoryProducts(categoryId);
    if (onCategorySelect) {
      onCategorySelect(categoryId, categoryName);
    }
  };

  // Если пришёл сигнал сфокусировать поиск из внешнего компонента
  useEffect(() => {
    if (focusSearch) {
      setSearchFocused(true);
      setSheetTranslate(0);
      setTimeout(() => {
        try {
          if (searchInputRef.current) {
            searchInputRef.current.focus();
          }
        } catch (e) {}
        if (typeof onFocusHandled === "function") onFocusHandled();
      }, 80);
    }
  }, [focusSearch, onFocusHandled]);

  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = fallbackImage;
  };

  const openProductModal = (product) => {
    if (onProductClick) {
      onProductClick(product);
    }
  };

  const quickAddToCart = (e, product) => {
    e.stopPropagation();
    if (onAddToCart) {
      onAddToCart(product);
    }
  };

  const getCartQuantity = (productId) => {
    const cartItem = cartItems.find((item) => item.product_id === productId);
    return cartItem ? cartItem.quantity : 0;
  };

  const updateQuantity = (productId, delta, e) => {
    e.stopPropagation();
    if (onUpdateQuantity) {
      onUpdateQuantity(productId, delta);
    }
  };

  const highlightMatch = (text, query) => {
    if (!query || !text || query.trim().length < 2) return text;
    try {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escapedQuery})`, "gi");
      const parts = text.split(regex);
      return parts.map((part, index) =>
        regex.test(part) ? (
          <span
            key={index}
            style={{
              background: "#fff3cd",
              fontWeight: "700",
              color: "#856404",
            }}
          >
            {part}
          </span>
        ) : (
          part
        )
      );
    } catch (error) {
      return text;
    }
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("recentSearches");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentQueries(parsed);
        }
      } catch (e) {
        console.warn("⚠️ Не удалось прочитать недавние запросы", e);
      }
    }
  }, []);

  const handleBannerTouchStart = () => {
    isManualScroll.current = true;
  };

  const handleBannerTouchEnd = () => {
    setTimeout(() => {
      isManualScroll.current = false;
    }, 5000);
  };

  const handleSheetTouchStart = (e) => {
    if (selectedCategory !== null || searchFocused) return;

    if (sheetTranslate === 0) {
      if (contentRef.current) {
        const scrollTop = contentRef.current.scrollTop;
        if (scrollTop === 0) {
          setAllowInternalScroll(false);
          isDragging.current = true;
          startY.current = e.touches[0].clientY;
          startTranslate.current = sheetTranslate;
          if (sheetRef.current) {
            sheetRef.current.style.transition = "none";
          }
        } else {
          setAllowInternalScroll(true);
        }
      }
      return;
    }

    setAllowInternalScroll(false);
    isDragging.current = true;
    startY.current = e.touches[0].clientY;
    startTranslate.current = sheetTranslate;
    if (sheetRef.current) {
      sheetRef.current.style.transition = "none";
    }
  };

  const handleSheetTouchMove = (e) => {
    if (!isDragging.current || selectedCategory !== null || searchFocused)
      return;

    const currentY = e.touches[0].clientY;
    const deltaY = currentY - startY.current;

    if (sheetTranslate === 0 && deltaY > 0) {
      const newTranslate = Math.max(
        0,
        Math.min(
          70,
          startTranslate.current + (deltaY / window.innerHeight) * 100
        )
      );
      setSheetTranslate(newTranslate);
      return;
    }

    if (sheetTranslate === 0 && deltaY < 0) {
      return;
    }

    const newTranslate = Math.max(
      0,
      Math.min(70, startTranslate.current + (deltaY / window.innerHeight) * 100)
    );
    setSheetTranslate(newTranslate);

    if (newTranslate === 0) {
      setIsHeaderFixed(true);
      setAllowInternalScroll(true);
    } else {
      setIsHeaderFixed(false);
      setAllowInternalScroll(false);
    }
  };

  const handleSheetTouchEnd = () => {
    if (!isDragging.current || !sheetRef.current) return;
    isDragging.current = false;
    sheetRef.current.style.transition =
      "transform 0.3s cubic-bezier(0.19, 1, 0.22, 1)";

    if (sheetTranslate < 0) {
      setSheetTranslate(0);
      setIsHeaderFixed(true);
      setAllowInternalScroll(true);
    } else if (sheetTranslate > 70) {
      setSheetTranslate(70);
      setIsHeaderFixed(false);
      setAllowInternalScroll(false);
    } else {
      if (sheetTranslate === 0) {
        setIsHeaderFixed(true);
        setAllowInternalScroll(true);
      } else {
        setIsHeaderFixed(false);
        setAllowInternalScroll(false);
      }
    }
  };

  const isProductView = selectedCategory !== null;
  const showSearchResults = searchFocused && searchQuery.trim().length >= 2;
  const isFullscreen = sheetTranslate === 0 || isProductView || searchFocused;

  const headerContent =
    isProductView || searchFocused ? (
      <div className={`samokat-header ${isHeaderFixed ? "fixed" : ""}`}>
        <button
          className="samokat-back-btn"
          onClick={handleBackClick}
          aria-label="Назад"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
          >
            <path
              d="M15 18L9 12L15 6"
              stroke="#333"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className="samokat-search-wrapper">
          <span className="samokat-search-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden
            >
              <path
                d="M21 21L16.65 16.65"
                stroke="#999"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="11" cy="11" r="6.2" stroke="#999" strokeWidth="1.6" />
            </svg>
          </span>
          <input
            type="text"
            className="samokat-search-input"
            placeholder="Искать в Самокате"
            value={searchQuery}
            onChange={handleSearchInput}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            ref={searchInputRef}
            autoFocus={searchFocused}
          />
          {searchQuery && (
            <button
              className="samokat-clear-btn"
              onClick={handleClearSearchClick}
              aria-label="Очистить"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden
              >
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="#666"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>
        {searchFocused && searchQuery.trim().length >= 2 && (
          <div className="search-suggestions">
            {searchSuggestions.length > 0 ? (
              searchSuggestions.map((item) => {
                const productId = item.product_id || item.id;
                return (
                  <button
                    key={productId}
                    className="suggestion-item"
                    onMouseDown={() => handleSuggestionClick(item)}
                  >
                    <div className="suggestion-name">
                      {highlightMatch(item.name, searchQuery)}
                    </div>
                    <div className="suggestion-price">
                      {parseFloat(item.price).toFixed(0)} сум
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="suggestion-empty">Ничего не найдено</div>
            )}
          </div>
        )}

        {searchFocused &&
          searchQuery.trim().length < 2 &&
          recentQueries.length > 0 && (
            <div className="search-suggestions">
              <div className="suggestion-header">
                Недавние запросы
                <button
                  className="suggestion-clear"
                  onMouseDown={() => {
                    localStorage.removeItem("recentSearches");
                    setRecentQueries([]);
                  }}
                >
                  Очистить
                </button>
              </div>
              {recentQueries.map((q) => (
                <button
                  key={q}
                  className="suggestion-item"
                  onMouseDown={() => handleRecentClick(q)}
                >
                  <div className="suggestion-name">{q}</div>
                </button>
              ))}
            </div>
          )}
      </div>
    ) : (
      <div
        className={`samokat-search-only ${isHeaderFixed ? "fixed" : ""}`}
        onClick={handleSearchFocus}
      >
        <span className="samokat-search-icon">🔍</span>
        <span className="samokat-search-placeholder">Искать в Самокате</span>
      </div>
    );

  const renderContent = () => {
    if (isProductView && !searchFocused) {
      return (
        <div className="products-view-container">
          {loading ? (
            <div className="loading-products">
              <SkeletonGrid count={6} />
            </div>
          ) : (
            <>
              {products.length > 0 ? (
                <div className="products-grid">
                  {products.map((product) => {
                    const productId = product.product_id || product.id;
                    const cartQty = getCartQuantity(productId);
                    const hasDiscount = product.price < 50000;
                    const oldPrice = parseFloat(product.price * 1.25).toFixed(
                      0
                    );
                    return (
                      <div
                        key={productId}
                        className="product-card"
                        onClick={() => openProductModal(product)}
                      >
                        <div className="product-image-wrapper">
                          {hasDiscount && (
                            <div className="product-badge">-15%</div>
                          )}
                          <img
                            src={product.image || fallbackImage}
                            alt={product.name}
                            className="product-image"
                            onError={handleImageError}
                          />
                        </div>
                        <div className="product-info">
                          <h3 className="product-name">{product.name}</h3>
                          <div className="product-weight">{product.unit}</div>
                          <div className="product-price-row">
                            {hasDiscount && (
                              <span className="old-price">{oldPrice} сум</span>
                            )}
                            <span className="product-price">
                              {parseFloat(product.price).toFixed(0)} сум
                            </span>
                          </div>
                          <div className="product-actions full-width-button-wrapper">
                            {cartQty === 0 ? (
                              <button
                                className="add-to-cart-button full-width-btn"
                                onClick={(e) => quickAddToCart(e, product)}
                              >
                                +
                              </button>
                            ) : (
                              <div className="quantity-selector full-width-btn">
                                <button
                                  className="quantity-button"
                                  onClick={(e) =>
                                    updateQuantity(productId, -1, e)
                                  }
                                >
                                  −
                                </button>
                                <span className="quantity-value">
                                  {cartQty}
                                </span>
                                <button
                                  className="quantity-button"
                                  onClick={(e) =>
                                    updateQuantity(productId, 1, e)
                                  }
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">📦</div>
                  <h3 className="empty-title">Ничего не найдено</h3>
                  <p className="empty-text">
                    В этой категории пока нет товаров
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      );
    }

    if (searchFocused) {
      if (showSearchResults) {
        return (
          <div className="samokat-search-results">
            {loading ? (
              <div className="loading-products">
                <SkeletonGrid count={6} />
              </div>
            ) : products.length > 0 ? (
              <>
                <div className="samokat-results-count">
                  Найдено товаров: {products.length}
                </div>
                <div className="products-grid">
                  {products.map((product) => {
                    const productId = product.product_id || product.id;
                    const cartQty = getCartQuantity(productId);
                    const hasDiscount = product.price < 50000;
                    const oldPrice = parseFloat(product.price * 1.25).toFixed(
                      0
                    );
                    return (
                      <div
                        key={productId}
                        className="product-card"
                        onClick={() => openProductModal(product)}
                      >
                        <div className="product-image-wrapper">
                          {hasDiscount && (
                            <div className="product-badge">-15%</div>
                          )}
                          <img
                            src={product.image || fallbackImage}
                            alt={product.name}
                            className="product-image"
                            onError={handleImageError}
                          />
                        </div>
                        <div className="product-info">
                          <h3 className="product-name">
                            {highlightMatch(product.name, searchQuery)}
                          </h3>
                          <div className="product-weight">{product.unit}</div>
                          <div className="product-price-row">
                            {hasDiscount && (
                              <span className="old-price">{oldPrice} сум</span>
                            )}
                            <span className="product-price">
                              {parseFloat(product.price).toFixed(0)} сум
                            </span>
                          </div>
                          <div className="product-actions full-width-button-wrapper">
                            {cartQty === 0 ? (
                              <button
                                className="add-to-cart-button full-width-btn"
                                onClick={(e) => quickAddToCart(e, product)}
                              >
                                +
                              </button>
                            ) : (
                              <div className="quantity-selector full-width-btn">
                                <button
                                  className="quantity-button"
                                  onClick={(e) =>
                                    updateQuantity(productId, -1, e)
                                  }
                                >
                                  −
                                </button>
                                <span className="quantity-value">
                                  {cartQty}
                                </span>
                                <button
                                  className="quantity-button"
                                  onClick={(e) =>
                                    updateQuantity(productId, 1, e)
                                  }
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">🔎</div>
                <h3 className="empty-title">Ничего не найдено</h3>
                <p className="empty-text">
                  По запросу "{searchQuery}" товары не найдены
                </p>
              </div>
            )}
          </div>
        );
      }

      return (
        <div className="samokat-categories-list">
          {categories.map((parentCategory) => (
            <div key={parentCategory.id} className="samokat-category-group">
              <h3 className="samokat-category-header">{parentCategory.name}</h3>
              <div className="samokat-subcategories">
                {parentCategory.subcategories &&
                parentCategory.subcategories.length > 0 ? (
                  parentCategory.subcategories.map((subcat) => (
                    <div
                      key={subcat.id}
                      className="samokat-subcategory-item"
                      onClick={() =>
                        handleCategoryClick(subcat.id, subcat.name)
                      }
                    >
                      <div className="samokat-subcategory-icon">
                        {subcat.image ? (
                          <img src={subcat.image} alt={subcat.name} />
                        ) : (
                          <span>📦</span>
                        )}
                      </div>
                      <span className="samokat-subcategory-name">
                        {subcat.name}
                      </span>
                    </div>
                  ))
                ) : (
                  <div
                    className="samokat-subcategory-item"
                    onClick={() =>
                      handleCategoryClick(
                        parentCategory.id,
                        parentCategory.name
                      )
                    }
                  >
                    <div className="samokat-subcategory-icon">
                      {parentCategory.image ? (
                        <img
                          src={parentCategory.image}
                          alt={parentCategory.name}
                        />
                      ) : (
                        <span>📦</span>
                      )}
                    </div>
                    <span className="samokat-subcategory-name">
                      {parentCategory.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="categories-only-content">
        <BrandsCarousel />

        {banners.length > 0 && (
          <div className="banners-section-modern">
            <div
              className="banners-carousel-multi"
              ref={bannerScrollRef}
              onTouchStart={handleBannerTouchStart}
              onTouchEnd={handleBannerTouchEnd}
              onMouseDown={handleBannerTouchStart}
              onMouseUp={handleBannerTouchEnd}
            >
              {banners.map(
                (banner) =>
                  banner.images &&
                  banner.images.map((img, idx) => (
                    <div
                      key={`${banner.id}-${idx}`}
                      className="banner-card-multi"
                    >
                      <img
                        src={img.url}
                        alt={banner.title || "Бренд"}
                        className="banner-image-multi"
                        onError={(e) => {
                          e.currentTarget.style.opacity = "0.3";
                        }}
                      />
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {categories.map((parentCategory) => (
          <div key={parentCategory.id} className="category-section">
            <h2 className="category-title">{parentCategory.name}</h2>
            {parentCategory.subcategories &&
            parentCategory.subcategories.length > 0 ? (
              <div className="subcategories-scroll">
                {parentCategory.subcategories.map((subcat) => (
                  <div
                    key={subcat.id}
                    className="subcategory-card-horizontal"
                    onClick={() => handleCategoryClick(subcat.id, subcat.name)}
                  >
                    <div className="subcategory-image-wrapper-horizontal">
                      {subcat.image ? (
                        <img
                          src={subcat.image}
                          alt={subcat.name}
                          className="subcategory-image-horizontal"
                        />
                      ) : (
                        <div className="subcategory-placeholder-horizontal">
                          📦
                        </div>
                      )}
                      <div className="subcategory-name-horizontal">
                        {subcat.name}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="subcategories-scroll">
                <div
                  className="subcategory-card-horizontal"
                  onClick={() =>
                    handleCategoryClick(parentCategory.id, parentCategory.name)
                  }
                >
                  <div className="subcategory-image-wrapper-horizontal">
                    {parentCategory.image ? (
                      <img
                        src={parentCategory.image}
                        alt={parentCategory.name}
                        className="subcategory-image-horizontal"
                      />
                    ) : (
                      <div className="subcategory-placeholder-horizontal">
                        📦
                      </div>
                    )}
                    <div className="subcategory-name-horizontal">
                      {parentCategory.name}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      ref={sheetRef}
      className={`categories-sheet ${isFullscreen ? "full-screen-view" : ""}`}
      style={{
        transform: isFullscreen
          ? "translateY(0)"
          : `translateY(${sheetTranslate}%)`,
        transition: isDragging.current
          ? "none"
          : "transform 0.3s cubic-bezier(0.19, 1, 0.22, 1)",
      }}
      onTouchStart={handleSheetTouchStart}
      onTouchMove={handleSheetTouchMove}
      onTouchEnd={handleSheetTouchEnd}
    >
      <div className="sheet-header-samokat">{headerContent}</div>
      <div
        className={`categories-content ${
          !allowInternalScroll && sheetTranslate !== 0 ? "no-scroll" : ""
        }`}
        ref={contentRef}
      >
        {renderContent()}
      </div>
    </div>
  );
}

export default CategoriesSheet;
