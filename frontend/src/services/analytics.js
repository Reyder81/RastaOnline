// Lightweight analytics dispatcher. Sends events to endpoint if provided.
const ANALYTICS_URL = process.env.REACT_APP_ANALYTICS_URL || "";

export function trackEvent(name, payload = {}) {
  const body = JSON.stringify({
    name,
    payload,
    ts: Date.now(),
  });

  if (!ANALYTICS_URL) {
    // Fallback: log to console for visibility.
    /* eslint-disable no-console */
    console.debug("📊 event", name, payload);
    return;
  }

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(ANALYTICS_URL, blob);
      return;
    }
    fetch(ANALYTICS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch (e) {
    // Ignore analytics failures.
  }
}

const analytics = { trackEvent };

export default analytics;
