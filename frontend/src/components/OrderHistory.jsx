import React from "react";
import "./OrderHistory.css";

function OrderHistory({ orders = [], onRepeat, onClose }) {
  return (
    <div className="history-overlay" onClick={onClose}>
      <div className="history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="history-header">
          <h3>История заказов</h3>
          <button className="history-close" onClick={onClose}>
            ✕
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="history-empty">История пуста</div>
        ) : (
          <div className="history-list">
            {orders.map((order) => (
              <div key={order.id} className="history-card">
                <div className="history-row">
                  <span>#{order.id}</span>
                  <span className="history-total">
                    {(order.total || 0).toFixed(0)} сум
                  </span>
                </div>
                <div className="history-meta">
                  {order.items?.length || 0} товар(ов) •{" "}
                  {order.deliveryMethod || "Доставка"}
                </div>
                <button
                  className="history-repeat"
                  onClick={() => onRepeat(order)}
                >
                  Повторить
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default OrderHistory;
