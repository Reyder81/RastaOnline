const TelegramBot = require("node-telegram-bot-api");

// BOT token must be provided via environment variable for security
const token = process.env.BOT_TOKEN;
if (!token) {
  console.error("FATAL: BOT_TOKEN is not set. Please set BOT_TOKEN in environment or .env file.");
  console.error("See .env.example for the variable name. Exiting.");
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: true });

// Вебхук для Bitrix24/CRM
const ORDER_WEBHOOK_URL =
  process.env.ORDER_WEBHOOK_URL ||
  "https://www.globalfood.uz/api/bitrix_webhook_receiver.php";

// URL мини-приложения (Web App). Меняйте через переменную окружения, чтобы не хардкодить.
const MINIAPP_URL =
  process.env.MINIAPP_URL || "https://www.globalfood.uz/miniapp";

// ID администратора (ваш Telegram ID)
const ADMIN_ID = process.env.ADMIN_ID || "-5018877574"; // Группа или личный чат

// Хранилище заказов для callback кнопок
const orders = new Map();

const formatCurrency = (value) =>
  Number(value || 0).toLocaleString("ru-RU") + " сум";

const buildAddressBlock = (data) => {
  if (data.deliveryMethod === "Самовывоз") return "🏪 Самовывоз";
  if (!data.address) return "—";
  const parts = [data.address.fullAddress || "—"];
  if (data.address.entrance) parts.push(`Подъезд ${data.address.entrance}`);
  if (data.address.floor) parts.push(`Этаж ${data.address.floor}`);
  if (data.address.apartment) parts.push(`Кв. ${data.address.apartment}`);
  if (data.address.comment) parts.push(`Комментарий: ${data.address.comment}`);
  if (data.coordinates && data.coordinates.length === 2) {
    const [lat, lon] = data.coordinates;
    parts.push(
      `Геолокация: https://yandex.ru/maps/?pt=${lon},${lat}&z=17&l=map`
    );
  }
  return parts.map((p) => `• ${p}`).join("\n");
};

const buildItemsBlock = (items = []) => {
  if (!items.length) return "—";
  return items
    .map(
      (item) =>
        `• ${item.name}\n  Кол-во: ${
          item.quantity
        } шт\n  Цена: ${formatCurrency(item.price)}\n  Сумма: ${formatCurrency(
          item.price * item.quantity
        )}`
    )
    .join("\n\n");
};

const sendOrderToWebhook = async (payload) => {
  if (!ORDER_WEBHOOK_URL) return;
  try {
    console.log("Webhook request", {
      url: ORDER_WEBHOOK_URL,
      orderId: payload.orderId,
      phone: payload.phone || payload.customer?.phone,
      total: payload.total,
    });
    const body = {
      orderId: payload.orderId || "",
      phone: payload.phone || payload.customer?.phone || "",
      total: payload.total || 0,
      currency: payload.currency || "UZS",
      paymentMethod: payload.paymentMethod || "",
      deliveryMethod: payload.deliveryMethod || "",
      address: payload.address?.fullAddress || "",
      comment: payload.comment || "",
      items: payload.items || payload.products || [],
      customer: payload.customer || {},
      raw: payload,
    };

    const res = await fetch(ORDER_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error("Webhook error", res.status, text);
    } else {
      console.log("Webhook ok", res.status, text);
    }
  } catch (e) {
    console.error("Webhook send failed", e);
  }
};

const buildCallButton = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  // Используем t.me deep-link, так как tel: не принимается в inline-кнопках
  return { text: "📞 Позвонить", url: `https://t.me/+${digits}` };
};

const formatClientDispatchMessage = (orderId, data) => {
  const itemsText = (data.products || [])
    .map(
      (item, i) =>
        `${i + 1}. ${item.name}\n   ${item.quantity} × ${formatCurrency(
          item.price
        )} = ${formatCurrency(item.price * item.quantity)}`
    )
    .join("\n\n");

  return `
🎉 <b>ВАШ ЗАКАЗ ОТПРАВЛЕН #${orderId}</b>

Ожидайте подтверждения от администратора.
Мы свяжемся с вами в ближайшее время!

📦 <b>Состав заказа:</b>
${itemsText || "—"}

💰 ИТОГО: ${formatCurrency(data.total)}
🚚 Способ: ${data.deliveryMethod || "Доставка"}
💳 Оплата: ${data.paymentMethod || "—"}
`;
};

const formatClientConfirmMessage = (orderId, data) => {
  return `
✅ <b>Ваш заказ #${orderId} принят!</b>

🧾 ${data.products?.length || 0} товаров на ${formatCurrency(data.total)}
🏠 Адрес: ${data.address?.fullAddress || "—"}
💳 Оплата: ${data.paymentMethod || "—"}
🚚 Доставка: ${data.deliveryMethod || "Доставка"}
`;
};

// Обработка данных от Web App
bot.on("web_app_data", (msg) => {
  const chatId = msg.chat.id;

  // Быстрый лог chat_id для отладки группы/клиента
  console.log("web_app_data from chat", {
    chatId,
    title: msg.chat.title,
    type: msg.chat.type,
  });

  try {
    const data = JSON.parse(msg.web_app_data.data);
    const orderId = data.order_id || Date.now(); // Используем order_id из БД или генерируем

    // Сохраняем заказ
    orders.set(orderId, {
      customer: data.customer,
      products: data.products,
      total: data.total,
      address: data.address,
      deliveryMethod: data.deliveryMethod || "Доставка",
      paymentMethod: data.paymentMethod || "Наличные",
      coordinates: data.coordinates,
      chatId: chatId,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    // Отправляем заказ во внешний вебхук (Bitrix24 / CRM)
    sendOrderToWebhook({
      orderId,
      customer: data.customer,
      products: data.products,
      total: data.total,
      address: data.address,
      deliveryMethod: data.deliveryMethod,
      paymentMethod: data.paymentMethod,
      coordinates: data.coordinates,
      comment: data.address?.comment,
      phone: data.customer?.phone,
      items: data.products,
      createdAt: Date.now(),
    });

    // Сообщение клиенту: оформленный заказ в обработке, ждите подтверждение
    if (chatId && `${chatId}` !== `${ADMIN_ID}`) {
      bot.sendMessage(chatId, formatClientDispatchMessage(orderId, data), {
        parse_mode: "HTML",
        disable_web_page_preview: true,
      });
    }

    // ========== СООБЩЕНИЕ АДМИНИСТРАТОРУ ==========
    const adminMessage = `
📦 <b>Заказ №${orderId}</b>
⏱ ${new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    })}

👤 Клиент: <b>${data.customer.name || "Клиент"}</b>
📞 Тел: <b>${data.customer.phone || "—"}</b>
🏠 Адрес:
${buildAddressBlock(data)}
💳 Оплата: <b>${data.paymentMethod}</b>
🚚 Доставка: <b>${data.deliveryMethod}</b>

🛒 <b>Состав заказа:</b>
${buildItemsBlock(data.products)}

💰 Итог к оплате: <b>${formatCurrency(data.total)}</b>
💬 Комментарий: ${data.address?.comment || "отсутствует"}
`;

    // Кнопки для админа
    const callBtn = buildCallButton(data.customer.phone);
    const keyboard = {
      inline_keyboard: [
        [
          { text: "✅ Принять заказ", callback_data: `accept_${orderId}` },
          { text: "❌ Отклонить", callback_data: `reject_${orderId}` },
        ],
      ],
    };

    if (callBtn) {
      keyboard.inline_keyboard.push([callBtn]);
    }

    // Отправляем текст только администратору + кнопки
    bot.sendMessage(ADMIN_ID, adminMessage, {
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: keyboard,
    });

    // Отправляем геолокацию если есть
    if (
      data.coordinates &&
      data.coordinates.length === 2 &&
      data.deliveryMethod === "Доставка"
    ) {
      bot.sendLocation(ADMIN_ID, data.coordinates[0], data.coordinates[1]);
    }
  } catch (error) {
    console.error("Error processing order:", error);
    bot.sendMessage(
      chatId,
      "❌ Ошибка при оформлении заказа. Попробуйте позже."
    );
  }
});

// Обработка кнопок админа
bot.on("callback_query", (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;
  const [action, orderIdStr] = data.split("_");
  const orderId = orderIdStr; // Может быть число или строка типа "WEB-123"

  let order = orders.get(orderId);

  // Если заказ не найден в памяти, создаём минимальную структуру
  if (!order) {
    // Пытаемся извлечь данные из сообщения
    const messageText = query.message.text || "";
    const phoneMatch = messageText.match(/📞\s*(\+?\d+)/);
    const phone = phoneMatch ? phoneMatch[1] : "";

    order = {
      customer: { phone: phone },
      total: 0,
      deliveryMethod: "Доставка",
      chatId: null,
      status: "pending",
    };

    orders.set(orderId, order);
  }

  if (action === "accept") {
    // Обновляем статус
    order.status = "accepted";
    orders.set(orderId, order);

    // Уведомляем админа
    bot.answerCallbackQuery(query.id, { text: "✅ Заказ принят!" });
    bot.editMessageText(`✅ *ЗАКАЗ #${orderId} ПРИНЯТ*\n\nКлиент уведомлен.`, {
      chat_id: chatId,
      message_id: query.message.message_id,
      parse_mode: "Markdown",
    });

    // Уведомляем клиента (если есть chatId)
    if (order.chatId && order.chatId !== "web_user") {
      bot.sendMessage(
        order.chatId,
        formatClientConfirmMessage(orderId, order),
        { parse_mode: "HTML", disable_web_page_preview: true }
      );
    }
  } else if (action === "reject") {
    // Обновляем статус
    order.status = "rejected";
    orders.set(orderId, order);

    // Уведомляем админа
    bot.answerCallbackQuery(query.id, { text: "❌ Заказ отклонён" });
    bot.editMessageText(
      `❌ *ЗАКАЗ #${orderId} ОТКЛОНЁН*\n\nКлиент уведомлен.`,
      {
        chat_id: chatId,
        message_id: query.message.message_id,
        parse_mode: "Markdown",
      }
    );

    // Уведомляем клиента (если есть chatId)
    if (order.chatId && order.chatId !== "web_user") {
      bot.sendMessage(
        order.chatId,
        `❌ Ваш заказ #${orderId} отклонён.\n\nПожалуйста, свяжитесь с нами для уточнения деталей: ${order.customer.phone}`,
        { parse_mode: "Markdown" }
      );
    }
  }
});

// Команда /start
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(chatId, "Добро пожаловать в GlobalFood! 🍎", {
    reply_markup: {
      keyboard: [
        [
          {
            text: "🛒 Открыть магазин",
            web_app: { url: MINIAPP_URL },
          },
        ],
      ],
      resize_keyboard: true,
    },
  });
});

console.log("Bot is running...");

// Команда /id для определения chat_id (нужно отключить privacy mode или писать в личку/группу)
bot.onText(/\/id/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `chat_id: ${msg.chat.id}\nchat_type: ${msg.chat.type}\nchat_title: ${
      msg.chat.title || "—"
    }`
  );
});
