import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import "./CategoriesSheet.css";
import BrandsCarousel from "./BrandsCarousel";

function CategoriesSheet({
  onCategorySelect,
  onProductClick,
  cartItems = [],
  onAddToCart,
  onUpdateQuantity,
}) {
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [sheetTranslate, setSheetTranslate] = useState(30); // Изменили начальное значение с 50 на 30
  const [initialPositionSet, setInitialPositionSet] = useState(false);
  const [isHeaderFixed, setIsHeaderFixed] = useState(false);
  const [allowInternalScroll, setAllowInternalScroll] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const sheetRef = useRef(null);
  const contentRef = useRef(null);
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startTranslate = useRef(0);
  const bannerScrollRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const autoScrollInterval = useRef(null);
  const isManualScroll = useRef(false);

  const API_BASE = "https://www.globalfood.uz/api";

  // Рассчитываем начальную позицию сразу под промо-баннерами
  useEffect(() => {
    if (!initialPositionSet) {
      const timer = setTimeout(() => {
        const promoBanners = document.querySelector(".promo-banner-section");
        if (promoBanners) {
          const bannersHeight = promoBanners.offsetHeight;
          const windowHeight = window.innerHeight;
          // Вычисляем процент: шторка начинается где заканчиваются баннеры
          // ⚠️ ИЗМЕНИТЕ ЭТО ЧИСЛО ДЛЯ РЕГУЛИРОВКИ ВЫСОТЫ ШТОРКИ ⚠️
          // Чем больше отрицательное число, тем выше поднимется шторка
          // Попробуйте: -20, -30, -40
          const initialTranslate = ((bannersHeight - 10) / windowHeight) * 100; // 👈 ИЗМЕНИТЕ -10 НА -20 ИЛИ -30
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

  useEffect(() => {
    loadCategories();
    loadBanners();
  }, []);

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

  const loadCategories = () => {
    setLoading(true);
    axios
      .get(`${API_BASE}/products.php?action=categories`)
      .then((response) => {
        if (Array.isArray(response.data) && response.data.length > 0) {
          const promises = response.data.map((parent) => {
            return axios
              .get(
                `${API_BASE}/products.php?action=subcategories&parent_id=${parent.id}`
              )
              .then((subResponse) => ({
                ...parent,
                subcategories: Array.isArray(subResponse.data)
                  ? subResponse.data
                  : [],
              }))
              .catch(() => ({ ...parent, subcategories: [] }));
          });
          Promise.all(promises).then((categoriesWithSubs) => {
            setCategories(categoriesWithSubs);
            setLoading(false);
          });
        } else {
          setCategories([]);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error("Ошибка загрузки категорий:", error);
        setCategories([]);
        setLoading(false);
      });
  };

  const loadBanners = () => {
    console.log("📦 Загрузка баннеров брендов...");
    axios
      .get(`${API_BASE}/brands.php`)
      .then((response) => {
        console.log("📦 Ответ brands.php:", response.data);
        if (Array.isArray(response.data)) {
          const brandBanners = response.data.filter((banner) => {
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
            `✅ Загружено баннеров брендов: ${brandBanners.length} из ${response.data.length}`
          );
          setBanners(brandBanners);
        } else {
          console.warn("⚠️ Неверный формат ответа brands.php");
          setBanners([]);
        }
      })
      .catch((error) => {
        console.error("❌ Ошибка загрузки баннеров:", error);
        setBanners([]);
      });
  };

  const loadCategoryProducts = useCallback(async (categoryId) => {
    if (!categoryId) return;
    console.log(`📦 Загрузка товаров для категории: ${categoryId}`);
    setLoading(true);
    setProducts([]);
    try {
      const response = await axios.get(
        `${API_BASE}/products.php?action=products&category_id=${categoryId}`
      );
      if (Array.isArray(response.data)) {
        setProducts(response.data);
      } else {
        setProducts([]);
      }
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
      setIsSearching(false);
      return;
    }
    console.log(`🔎 Поиск: "${query}"`);
    setIsSearching(true);
    setLoading(true);
    try {
      const response = await axios.get(
        `${API_BASE}/search.php?q=${encodeURIComponent(query)}`
      );
      if (response.data.success && Array.isArray(response.data.results)) {
        console.log(`✅ Найдено: ${response.data.count}`);
        setProducts(response.data.results);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error("❌ Ошибка поиска:", error);
      setProducts([]);
    } finally {
      setLoading(false);
      setIsSearching(false);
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
      setLoading(false);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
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
    setIsSearching(false);
  };

  const handleBackClick = () => {
    setSearchQuery("");
    setProducts([]);
    setSearchFocused(false);
    setSelectedCategory(null);
    setSheetTranslate(5);
  };

  const handleCategoryClick = (categoryId) => {
    setSelectedCategory(categoryId);
    setSearchFocused(false);
    setSearchQuery("");
    setSheetTranslate(0);
    loadCategoryProducts(categoryId);
    if (onCategorySelect) {
      onCategorySelect(categoryId);
    }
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

    // Если шторка полностью открыта, проверяем можно ли скроллить
    if (sheetTranslate === 0) {
      if (contentRef.current) {
        const scrollTop = contentRef.current.scrollTop;
        // Разрешаем перетаскивание только если скролл в самом верху
        if (scrollTop === 0) {
          setAllowInternalScroll(false);
          isDragging.current = true;
          startY.current = e.touches[0].clientY;
          startTranslate.current = sheetTranslate;
          if (sheetRef.current) {
            sheetRef.current.style.transition = "none";
          }
        } else {
          // Разрешаем внутренний скролл
          setAllowInternalScroll(true);
        }
      }
      return;
    }

    // Если шторка не полностью открыта, всегда разрешаем перетаскивание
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

    // Если шторка полностью открыта и пользователь тянет вниз
    if (sheetTranslate === 0 && deltaY > 0) {
      // Перетаскиваем шторку вниз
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

    // Если шторка полностью открыта и пользователь тянет вверх
    if (sheetTranslate === 0 && deltaY < 0) {
      // Разрешаем внутренний скролл
      return;
    }

    // Обычное перетаскивание шторки
    const newTranslate = Math.max(
      0,
      Math.min(70, startTranslate.current + (deltaY / window.innerHeight) * 100)
    );
    setSheetTranslate(newTranslate);

    // Обновляем состояние фиксации header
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

    // Убрали snap points - шторка остается где её отпустили
    // Только проверяем границы: не выше 0 и не ниже 70
    if (sheetTranslate < 0) {
      setSheetTranslate(0);
      setIsHeaderFixed(true);
      setAllowInternalScroll(true);
    } else if (sheetTranslate > 70) {
      setSheetTranslate(70);
      setIsHeaderFixed(false);
      setAllowInternalScroll(false);
    } else {
      // Оставляем шторку там, где пользователь её отпустил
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
        <button className="samokat-back-btn" onClick={handleBackClick}>
          ←
        </button>
        <div className="samokat-search-wrapper">
          <span className="samokat-search-icon">🔍</span>
          <input
            type="text"
            className="samokat-search-input"
            placeholder="Искать в GlobalFood"
            value={searchQuery}
            onChange={handleSearchInput}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            autoFocus={searchFocused}
          />
          {searchQuery && (
            <button
              className="samokat-clear-btn"
              onClick={handleClearSearchClick}
            >
              ✕
            </button>
          )}
        </div>
      </div>
    ) : (
      <div
        className={`samokat-search-only ${isHeaderFixed ? "fixed" : ""}`}
        onClick={handleSearchFocus}
      >
        <span className="samokat-search-icon">🔍</span>
        <span className="samokat-search-placeholder">Искать в GlobalFood</span>
      </div>
    );

  const renderContent = () => {
    if (isProductView && !searchFocused) {
      return (
        <div className="products-view-container">
          {loading ? (
            <div className="loading-products">
              <div className="spinner"></div>
              <p>Загружаем товары...</p>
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
                            src={product.image || "/placeholder.png"}
                            alt={product.name}
                            className="product-image"
                            onError={(e) => {
                              e.target.src = "/placeholder.png";
                            }}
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
                <div className="spinner"></div>
                <p>Ищем товары...</p>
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
                            src={product.image || "/placeholder.png"}
                            alt={product.name}
                            className="product-image"
                            onError={(e) => {
                              e.target.src = "/placeholder.png";
                            }}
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
                      onClick={() => handleCategoryClick(subcat.id)}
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
                    onClick={() => handleCategoryClick(parentCategory.id)}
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
                    onClick={() => handleCategoryClick(subcat.id)}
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
                  onClick={() => handleCategoryClick(parentCategory.id)}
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
