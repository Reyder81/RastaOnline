// src/components/AddressSearchInput.jsx
import React, { useState, useRef, useEffect } from "react";
import "./AddressSearchInput.css";

function AddressSearchInput({ searchFn, onSelect }) {
  const [query, setQuery] = useState("");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef(null);

  // Отменяем предыдущий запрос при размонтировании компонента
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  async function handleInput(e) {
    const q = e.target.value;
    setQuery(q);

    // Если поле пустое, очищаем подсказки
    if (q.length === 0) {
      setList([]);
      setLoading(false);
      return;
    }

    // Начинаем поиск сразу со 2 символов (живой поиск)
    if (q.length >= 2) {
      // Отменяем предыдущий запрос если он еще идет
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Создаем новый AbortController
      abortControllerRef.current = new AbortController();

      setLoading(true);
      try {
        const res = await searchFn(q, abortControllerRef.current.signal);
        // Проверяем, что запрос не был отменен
        if (!abortControllerRef.current.signal.aborted) {
          setList(res);
          setLoading(false);
        }
      } catch (err) {
        // Игнорируем ошибки отмены запроса
        if (err.name !== "AbortError") {
          console.error("❌ Ошибка поиска адреса:", err);
          setLoading(false);
        }
      }
    } else {
      setList([]);
      setLoading(false);
    }
  }

  return (
    <div className="address-input-wrapper">
      <input
        className="address-input"
        value={query}
        onChange={handleInput}
        placeholder="Поиск адреса (от 2 символов)"
      />

      {loading && (
        <div className="address-suggest-box">
          <div className="address-suggest-loading">Загружаем подсказки...</div>
        </div>
      )}

      {!loading && list.length > 0 && (
        <div className="address-suggest-box">
          {list.map((item, i) => (
            <div
              key={i}
              className="address-suggest-item"
              onClick={() => {
                setQuery(item.shortAddress);
                setList([]);
                onSelect(item);
              }}
            >
              {item.shortAddress}
            </div>
          ))}
        </div>
      )}

      {!loading &&
        query.length > 0 &&
        list.length === 0 &&
        query.length >= 2 && (
          <div className="address-suggest-box">
            <div className="address-suggest-empty">Ничего не найдено</div>
          </div>
        )}
    </div>
  );
}

export default AddressSearchInput;
