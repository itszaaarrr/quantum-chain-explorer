# Ethernal Explorer - Frontend Engineer Quickstart

This guide helps you get the explorer running locally and start making UI changes fast. It assumes basic Node.js familiarity; Docker is used only for Postgres, Redis and Soketi.

## 1) Create environment files

Create these two files exactly as shown.

### /run/.env (backend)

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=ethernal_dev
PORT=8000

# Application Configuration
APP_URL=http://localhost:8080
API_ENDPOINT=http://localhost:8888
NODE_ENV=development
APP_DOMAIN=localhost:8080

# Encryption Keys (generate new ones for dev)
ENCRYPTION_KEY=cd255e1c426c5d9327f251e53e2030ede05ee44aa093ddba7a6ffc5c22002de4
ENCRYPTION_JWT_SECRET=8409524b07d6754fc15305f326ec7b7c4fb7f85dcc51248f836d407c8d2bcce7

# Redis
REDIS_URL=redis://localhost:6379
BULLBOARD_USERNAME=admin 
BULLBOARD_PASSWORD=admin

LOG_LEVEL=debug
SINGLE_TENANT_NAME=armchain
SINGLE_TENANT_RPC=ws://localhost:4001
SINGLE_TENANT_PUBLIC=true
SINGLE_TENANT_DOMAIN=localhost:8080
CHAIN_ID=3

# Pusher/Soketi (backend)
SOKETI_DEFAULT_APP_ID=app
SOKETI_DEFAULT_APP_KEY=app-key
SOKETI_DEFAULT_APP_SECRET=app-secret
SOKETI_USE_TLS=0
SOKETI_HOST=127.0.0.1
SOKETI_SCHEME=http
SOKETI_PORT=6001
SOKETI_DEBUG=1
```

### .env.development (frontend root)

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=ethernal_dev

# App
APP_URL=http://localhost:8080
VITE_MAIN_DOMAIN=ethernal.local:8080  
VITE_TOKEN_SYMBOL=ARM
APP_DOMAIN=ethernal.local  
API_ENDPOINT=http://localhost:8000
NODE_ENV=development

# Encryption Keys (dev)
ENCRYPTION_KEY=KzcHrebyqfouOVsb5QBz2m31KDlkMj1p5WWyCLR8wWhfaOt1WHMrvqMMtLggfdmN
ENCRYPTION_JWT_SECREe=bcafddb7f80e10105a3c958e61227e7ab728ae15d7f90239388d0a5742d814d0

# Firebase (optional)
FIREBASE_SIGNER_KEY=your-firebase-signer-key
FIREBASE_SALT_SEPARATOR=your-salt-separator
FIREBASE_ROUNDS=8
FIREBASE_MEM_COST=14

# Redis
REDIS_URL=redis://localhost:6379

# Crypto Scheme
CRYPTO_SCHEME=armchain

LOG_LEVEL=debug

# Frontend Soketi (Pusher)
VITE_SOKETI_HOST=localhost
VITE_SOKETI_FORCE_TLS=0
VITE_SOKETI_PORT=6001
VITE_SOKETI_KEY=app-key
VITE_SOKETI_WSS_PORT=6001

# Frontend API root used for Pusher private-channel auth
VITE_API_ROOT=http://localhost:8000
```

Notes:
- If you change Soketi ports or keys, keep frontend and backend in sync.
- For local development, keep `SOKETI_HOST`/`VITE_SOKETI_HOST` as `localhost` and TLS disabled.

## 2) Start infra (Docker)

Run these in a terminal (only once per session):

```
docker run -d --name ethernal-postgres \
  -e POSTGRES_DB=ethernal_dev \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:13-trixie

docker run -d --name ethernal-redis \
  -p 6379:6379 \
  redis:7-alpine
  
docker run -d --name ethernal-soketi \
  -p 6001:6001 -p 9601:9601 \
  quay.io/soketi/soketi:1.4-16-debian
```

Health checks:
- Postgres: `psql postgres://postgres:postgres@localhost:5432/ethernal_dev -c '\dt'`
- Redis: `redis-cli -p 6379 ping` → PONG
- Soketi: `curl -s http://localhost:9601/usage`

## 3) Initialize DB schema

```
cd run
npm install -g sequelize-cli || true
npx sequelize db:migrate
# optional: npx sequelize db:seed:all
cd ..
```

## 4) Run the app (4 terminals)

1) API (backend)
```
cd run && npm install && npm run start
```

2) Frontend (Vite dev server with HMR)
```
yarn install
yarn dev
```

3) Low-priority worker
```
cd run && npm run worker:low
```

4) High-priority worker (with Soketi env)
```
cd run 
set -a; source ./.env; set +a
export SOKETI_HOST=localhost SOKETI_SCHEME=http SOKETI_USE_TLS=0
npm run worker:high
```

Why step 4 matters: workers publish realtime events (blocks/txs) to Soketi; they need the same `.env` as the backend.

## 5) Making UI changes

- Frontend lives under `src/`. Components are in `src/components/`. Start by editing:
  - `src/components/BlockList.vue` (table of latest blocks, realtime updates)
  - `src/components/OverviewStats.vue` (top stats like total tx count, 24h tx count)
- With `yarn dev` running, edits hot-reload instantly in the browser.
- Realtime comes via Soketi (Pusher protocol). The client is initialized in `src/plugins/pusher.js`. If you need to debug:
  - Open devtools; you’ll see `[PUSHER DEBUG]` logs for connection, subscription and events.
  - Ensure `.env.development` has `VITE_SOKETI_*` values that match the backend/worker `.env`.

## 6) Useful troubleshooting

- No realtime updates? Verify:
  - Workers are running (terminals 3 and 4)
  - Workers printed lines like `pusher event accepted by soketi`
  - Soketi usage increments: `curl -s http://localhost:9601/usage | jq` (messagesCount)
  - Frontend console shows `Pusher connected successfully` and subscription logs

- “Latest Block” mismatches list? We already refresh on new-block with immediate and delayed fetch. If still off, hard refresh the page to reset local state.

- Stripe-related errors in logs? We removed Stripe references from local dev paths; if you still hit billing routes, avoid those endpoints in dev.

## 7) Where to change things (cheatsheet)

- Realtime client: `src/plugins/pusher.js`
- Blocks list: `src/components/BlockList.vue`
- Top stats: `src/components/OverviewStats.vue`
- Server routes: `run/api/`
- DB models: `run/models/`

## 8) FAQ

- Q: Do I need Docker Desktop for the app itself?  
  A: No. Only Postgres, Redis, Soketi are run via Docker here. Backend and frontend run via Node and Vite.

- Q: Can I run only the frontend?  
  A: Yes, but the UI will show placeholders without the backend. For a realistic flow, run all 4 processes.

- Q: Private channels aren’t subscribing.  
  A: Ensure `VITE_API_ROOT` points to the backend and you are authenticated (token in localStorage) so `/api/pusher/authorization` succeeds.

That’s it — you’re ready to build UI features. If anything fails, paste the error and your `.env` snippets into the team chat.


