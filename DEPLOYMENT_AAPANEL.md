# aaPanel Deployment Notes

The browser error below means the domain is serving the React app, but `/api` is not reaching the Node backend:

```text
GET https://announce.aimdev.online/api/auth/me 404
```

The backend already exposes `GET /api/auth/me`. Fix hosting so `/api/*` is handled by Node.

## Recommended Single Node App

Use the Node backend as the website process and let it serve the built React files in production.

1. Build the frontend:

```bash
cd frontend
npm install
npm run build
```

2. Install backend dependencies:

```bash
cd ../backend
npm install
```

3. In aaPanel Node Project:

```text
Project path: /path/to/announce/backend
Startup file: src/server.js
Port: 4001
Run command: npm start
```

4. Backend environment:

```text
NODE_ENV=production
PORT=4001
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DBNAME
JWT_SECRET=use-a-long-random-secret
SERVICE_API_KEY=use-a-long-random-service-key
COOKIE_SECURE=true
CORS_ORIGIN=https://announce.aimdev.online
```

5. Point the domain reverse proxy to:

```text
http://127.0.0.1:4001
```

Test these URLs:

```text
https://announce.aimdev.online/api/health
https://announce.aimdev.online/api/auth/me
```

`/api/health` should return JSON. `/api/auth/me` should return `401 Authentication required` before login, not `404`.

## Alternative: Static Frontend Plus API Proxy

If aaPanel serves `frontend/dist` as a static website, add an Nginx reverse proxy rule before the frontend fallback:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:4001/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location / {
    try_files $uri $uri/ /index.html;
}
```

Do not rewrite `/api/auth/me` to `/index.html`; that is the common cause of the 404 seen in the browser console.
