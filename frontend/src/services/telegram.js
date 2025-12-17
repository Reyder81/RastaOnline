const BOT_TOKEN = process.env.REACT_APP_TG_BOT_TOKEN || "";
const ADMIN_CHAT_ID = process.env.REACT_APP_TG_ADMIN_CHAT_ID || "";
const apiBase = BOT_TOKEN ? `https://api.telegram.org/bot${BOT_TOKEN}` : "";

const formatCurrency = (v) => `${Number(v || 0).toLocaleString("ru-RU")} сум`;

const formatGeoLink = (coords) => {
	if (!coords || coords.length !== 2) return "";
	const [lat, lon] = coords;
	return `https://yandex.ru/maps/?pt=${lon},${lat}&z=17&l=map`;
};

const formatAdminMessage = (p) => {
	const geoLink = p.coordinates ? formatGeoLink(p.coordinates) : "";
	const address = p.address?.fullAddress || "—";
	const addressLine = geoLink ? `${address}\nГеолокация: ${geoLink}` : address;
	const itemsText = (p.items || [])
		.map(
			(item) =>
				`• ${item.name}\n  Кол-во: ${
					item.quantity
				} шт\n  Цена: ${formatCurrency(item.price)}\n  Сумма: ${formatCurrency(
					item.price * item.quantity
				)}`
		)
		.join("\n\n");

	return `
📦 <b>Заказ №${p.orderId}</b>

👤 Клиент: <b>${p.customer?.name || "Клиент"}</b>
📞 Тел: <b>${p.customer?.phone || "—"}</b>
🏠 Адрес:
${addressLine}
💳 Оплата: <b>${p.payment || "—"}</b>
🚚 Доставка: <b>${p.slot || p.deliveryMethod || "Ближайший"}</b>

🛒 <b>Состав заказа:</b>
${itemsText || "—"}

💰 Итог к оплате: <b>${formatCurrency(p.total)}</b>
💬 Комментарий: ${p.comment || "—"}
`;
};

const sendMessage = async (chatId, text, replyMarkup) => {
	if (!apiBase || !chatId || !text) return;
	try {
		const res = await fetch(`${apiBase}/sendMessage`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				chat_id: chatId,
				text,
				parse_mode: "HTML",
				disable_web_page_preview: true,
				reply_markup: replyMarkup,
			}),
		});
		if (!res.ok) {
			const errText = await res.text();
			console.error("Telegram sendMessage failed", res.status, errText);
		}
	} catch (e) {
		console.error("Telegram sendMessage error", e);
	}
};

const sendLocation = async (chatId, coords) => {
	if (!apiBase || !chatId || !coords || coords.length !== 2) return;
	const [lat, lon] = coords;
	try {
		const res = await fetch(`${apiBase}/sendLocation`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ chat_id: chatId, latitude: lat, longitude: lon }),
		});
		if (!res.ok) {
			const errText = await res.text();
			console.error("Telegram sendLocation failed", res.status, errText);
		}
	} catch (e) {
		console.error("Telegram sendLocation error", e);
	}
};

const buildCallButton = (phone) => {
	const digits = String(phone || "").replace(/\D/g, "");
	if (!digits) return null;
	return { text: "📞 Позвонить", url: `https://t.me/+${digits}` };
};

const notifyOrder = (payload = {}) => {
	const orderId = payload.orderId || Date.now();

	// Отправляем данные в Telegram Mini App, чтобы бот получил web_app_data
	const tg = window.Telegram?.WebApp;
	let sentViaWebApp = false;
	if (tg && typeof tg.sendData === "function") {
		try {
			tg.sendData(
				JSON.stringify({
					...payload,
					orderId,
					paymentMethod: payload.payment,
					deliveryMethod: payload.deliveryMethod,
				})
			);
			sentViaWebApp = true;
		} catch (e) {
			console.error("Telegram sendData error", e);
		}
	}

	// Фолбэк: шлём напрямую администратору через Bot API только если не ушло через WebApp
	if (sentViaWebApp) return;
	if (!apiBase || !ADMIN_CHAT_ID) return;
	const keyboard = {
		inline_keyboard: [
			[
				{ text: "✅ Принять заказ", callback_data: `accept_${orderId}` },
				{ text: "❌ Отклонить", callback_data: `reject_${orderId}` },
			],
		].filter((row) => row.length > 0),
	};
	const callBtn = buildCallButton(payload.customer?.phone);
	if (callBtn) {
		keyboard.inline_keyboard.push([callBtn]);
	}

	sendMessage(ADMIN_CHAT_ID, formatAdminMessage({ ...payload, orderId }), keyboard);
	if (payload.coordinates) {
		sendLocation(ADMIN_CHAT_ID, payload.coordinates);
	}
};

export default { notifyOrder };
