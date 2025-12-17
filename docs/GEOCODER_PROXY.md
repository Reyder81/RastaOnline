# Geocoder proxy (DaData) for RastaOnline

This project includes a small optional proxy server that hides the DaData API key
from the frontend. Run this on a secure backend and set the key as an environment
variable. The frontend should call the proxy URL (set in `REACT_APP_GEOCODER_URL`) instead
of calling DaData directly.

## Why use a proxy

- Keeps your DaData API key secret (not exposed in client bundles)
- Allows you to implement caching, rate-limiting and other protections
- Easier rotation and centralized logging

## Quick setup (local development)

1. Go to `server/` and install dependencies:

```bash
cd server
npm install
```

2. Create a `.env` (or set env vars) for the server with your DaData key:

```
SERVER_DADATA_KEY=your_real_dadata_key_here
PORT=3001
```

3. Start the proxy:

```bash
npm start
```

The proxy will expose `POST /geocode` which accepts JSON body:

```json
{ "lat": 41.3, "lon": 69.2, "count": 1, "radius_meters": 100 }
```

and forwards the request to DaData with the server-side key.

4. Configure the frontend to use the proxy by setting `REACT_APP_GEOCODER_URL` in
   `frontend/.env` (or your env provider):

```
REACT_APP_GEOCODER_URL=http://localhost:3001/geocode
```

Now when user interacts with MapPicker the frontend will call your proxy instead
of calling DaData directly.

## Rotation of DaData key (recommended steps)

1. Get a new key from DaData (in BotFather or DaData dashboard).
2. Update `SERVER_DADATA_KEY` on the server (preferably via your secrets manager or environment variables).
3. Restart the proxy server (or reload config) so it uses the new key.
4. Optionally, remove the old key from any frontend envs and repository history.

## Security notes

- Never commit `SERVER_DADATA_KEY` or `REACT_APP_DADATA_KEY` to the public repository.
- Use HTTPS in production for your proxy.
- Add rate-limiting and IP filtering to the proxy if exposed publicly.

\*\*\* End of document
