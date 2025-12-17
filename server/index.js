const express = require("express");
const fetch = require("node-fetch");
const bodyParser = require("body-parser");

const app = express();
const port = process.env.PORT || 3001;

app.use(bodyParser.json());

const DADATA_URL =
  "https://suggestions.dadata.ru/suggestions/api/4_1/rs/geolocate/address";
const DADATA_KEY = process.env.SERVER_DADATA_KEY || process.env.DADATA_KEY;

if (!DADATA_KEY) {
  console.warn(
    "Warning: SERVER_DADATA_KEY is not set. The geocoder proxy will return 503."
  );
}

app.post("/geocode", async (req, res) => {
  try {
    if (!DADATA_KEY) {
      return res.status(503).json({ error: "Geocoder not configured" });
    }

    const { lat, lon, count = 1, radius_meters = 100 } = req.body || {};

    if (typeof lat !== "number" || typeof lon !== "number") {
      return res.status(400).json({ error: "lat and lon numeric required" });
    }

    const response = await fetch(DADATA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${DADATA_KEY}`,
      },
      body: JSON.stringify({ lat, lon, count, radius_meters }),
    });

    const data = await response.text();
    // forward status and body
    res.status(response.status).send(data);
  } catch (e) {
    console.error("Geocode proxy error", e);
    res.status(500).json({ error: "Internal proxy error" });
  }
});

app.get("/", (req, res) => {
  res.send("RastaOnline geocoder proxy");
});

app.listen(port, () => {
  console.log(`Geocoder proxy listening on http://localhost:${port}`);
});
