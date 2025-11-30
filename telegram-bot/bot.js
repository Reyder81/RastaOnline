const TelegramBot = require("node-telegram-bot-api");

const token = "8152825451:AAFHFbyS6QWj_mEKcaKKggHud6N9tRYE8hw";
const bot = new TelegramBot(token, { polling: true });

// ID администратора (ваш Telegram ID)
const ADMIN_ID = "661735730"; // Замените на ваш ID

// Обработка данных от Web App
bot.on("web_app_data", (msg) => {
  const chatId = msg.chat.id;

  try {
    const data = JSON.parse(msg.web_app_data.data);

    // Формируем сообщение
    let message = "🛒 *НОВЫЙ ЗАКАЗ*\n\n";

    data.order.forEach((item, index) => {
      message += `${index + 1}. ${item.name}\n`;
      message += `   Цена: ${item.price.toLocaleString("ru-RU")} сум\n`;
      message += `   Количество: ${item.quantity} ${item.unit}\n`;
      message += `   Сумма: ${(item.price * item.quantity).toLocaleString(
        "ru-RU"
      )} сум\n\n`;
    });

    message += `💰 *Итого: ${data.total.toLocaleString("ru-RU")} сум*\n\n`;
    message += `👤 Клиент: ${data.user.first_name}`;
    if (data.user.last_name) message += ` ${data.user.last_name}`;
    if (data.user.username) message += ` (@${data.user.username})`;
    message += `\nID: ${data.user.id}`;

    // Отправляем администратору
    bot.sendMessage(ADMIN_ID, message, { parse_mode: "Markdown" });

    // Подтверждение клиенту
    bot.sendMessage(
      chatId,
      "✅ Ваш заказ принят! Мы свяжемся с вами в ближайшее время."
    );
  } catch (error) {
    console.error("Error processing order:", error);
    bot.sendMessage(
      chatId,
      "❌ Ошибка при оформлении заказа. Попробуйте позже."
    );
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
            web_app: { url: "https://your-miniapp-url.com" }, // Замените на URL вашего приложения
          },
        ],
      ],
      resize_keyboard: true,
    },
  });
});

console.log("Bot is running...");
