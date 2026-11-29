# 🌻 i-chat: Server

Real-time **one-to-one** chat server for the i-chat app, built with Node.js, [Socket.IO](https://socket.io) and [PostgreSQL](https://www.postgresql.org).

- **Accounts:** sign up and log in with a username and password (bcrypt-hashed), using JWT login tokens
- Wrong-password limit: 10 tries per username per 15 minutes
- 8 dummy contacts seeded in PostgreSQL to test with
- One-to-one conversations with full message history
- Chat list sorted by latest message, with unread counts
- Read receipts: ✓ sent, ✓✓ delivered, coloured ✓✓ read
- Typing indicator, online status and "last seen"
- Every client input is validated; you can only access your own conversations

## Setup

Requires **Node.js 22.9+** and **PostgreSQL** (tested with 18) running locally.

```bash
cd server
npm install
cp .env.example .env      # then set PGPASSWORD and a random JWT_SECRET (see below)
npm run db:setup          # creates the database, tables and dummy contacts
npm run dev               # restarts automatically when you edit files
```

The server listens on `http://localhost:3000`. Check it:

```bash
curl http://localhost:3000/health      # {"status":"ok"} (also checks the database)
curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"daisy","password":"sunflower123"}'   # {"token":"…","user":{…}}
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with auto-restart |
| `npm start` | Start |
| `npm run db:setup` | Create database, run new migrations, seed dummy data **only if empty** |
| `npm run db:reset` | ⚠️ Wipe all chats and re-seed the dummy data |
| `npm test` | Run tests against a **separate** `sunflower_chat_test` database |

### Settings (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `PGHOST` / `PGPORT` | `localhost` / `5432` | PostgreSQL server |
| `PGUSER` / `PGPASSWORD` | `postgres` / none | PostgreSQL login |
| `JWT_SECRET` | **required** | Signs login tokens. At least 32 random characters. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Changing it logs everyone out. |
| `PGDATABASE` | `sunflower_chat` | Database for the app |
| `PGDATABASE_TEST` | `sunflower_chat_test` | Database for `npm test` (wiped every run) |
| `PORT` | `3000` | HTTP / Socket.IO port |
| `CORS_ORIGIN` | `*` | Allowed browser origins (native apps are not affected) |
| `MESSAGE_PAGE_SIZE` | `50` | Messages per page of history |
| `NODE_ENV` | none | `production` = never add demo accounts, and refuse `db:reset` |
| `SEED_DEMO_DATA` | `true` (dev) / `false` (production) | Override whether `db:setup` adds the 8 demo accounts |
| `TRUST_PROXY` | `false` | `true` behind Render or similar, so the wrong-password limit sees real visitor IPs |
| `PGSSLMODE` | none | `require` for hosted Postgres (Neon, Render) |

`.env` is ignored by git, so your database password and JWT secret are never committed.

## Database

Tables are created by the SQL files in [`src/db/migrations/`](src/db/migrations/). Each file runs once and is recorded in `schema_migrations`. To change the schema, add a new numbered file such as `002_add_something.sql`, then run `npm run db:setup`.

| Table | Holds |
|---|---|
| `users` | Username, bcrypt `password_hash`, name, phone (seeded users only), about, avatar colour, last seen |
| `conversations` | One row per pair of people (`user_a_id < user_b_id`) |
| `messages` | Text, sender, `created_at`, `delivered_at`, `read_at` |

The dummy contacts and sample chats are defined in [`src/db/seed.js`](src/db/seed.js). The phone numbers use the fictional 555-01xx range.

**Demo logins:** `daisy`, `rowan`, `kai`, `priya`, `leo`, `mia`, `omar` and `zoe`, all with the password **`sunflower123`**. This is for local testing only; don't seed a public server with it.

You can browse the data in **pgAdmin** under *Databases → sunflower_chat → Schemas → public → Tables*.

## Socket.IO API

### Accounts (HTTP, JSON)

| Request | Body | Reply |
|---|---|---|
| `POST /api/auth/signup` | `{ username, name, password }` | `201 { token, user }` · `409` username taken · `400` invalid |
| `POST /api/auth/login` | `{ username, password }` | `200 { token, user }` · `401` wrong login · `429` too many tries |
| `GET /api/me` | Header `Authorization: Bearer <token>` | `200 { user }` · `401` bad or expired token |

Rules: usernames are 3–20 characters (`a-z`, `0-9`, `_`) and are stored in lowercase. Passwords are 8–72 bytes. Tokens last 30 days. Login errors never reveal whether a username exists.

### Connecting

Connect with the token from signup or login:

```js
import { io } from 'socket.io-client';
const socket = io('http://<server-ip>:3000', { auth: { token } });
```

Missing, forged or expired tokens are refused with a `connect_error` ("Please log in again").

### Client → server

Every event replies through an acknowledgement: `{ ok: true, ... }`, or `{ ok: false, error }` with a message you can show to the user.

| Event | Payload | Reply |
|---|---|---|
| `contacts:list` | none | `{ contacts: Contact[] }` (everyone except you, A–Z) |
| `chats:list` | none | `{ chats: [{ id, contact, lastMessage, unreadCount }] }`, newest first |
| `chat:open` | `{ contactId }` | `{ chat: { id, contact }, messages, hasMore }`. Creates the chat if needed and marks it read. |
| `messages:history` | `{ conversationId, beforeId }` | `{ messages, hasMore }` (older page) |
| `message:send` | `{ conversationId, text }` | `{ message }` |
| `messages:read` | `{ conversationId }` | `{ count }`. Send it when new messages arrive in an open chat. |
| `typing` | `{ conversationId, isTyping }` | Forwarded to the other person |

```js
const { chat, messages } = await socket.emitWithAck('chat:open', { contactId: 2 });
await socket.emitWithAck('message:send', { conversationId: chat.id, text: 'Hello!' });
```

### Server → client

| Event | Payload | When |
|---|---|---|
| `message:new` | `Message` | A message was sent in one of your chats (to you, or by you from any device) |
| `message:status` | `{ conversationId, messageIds, deliveredAt, readAt? }` | Your messages were delivered (✓✓) or read (`readAt` set) |
| `typing` | `{ conversationId, userId, isTyping }` | The other person started or stopped typing |
| `presence` | `{ userId, online, lastSeenAt }` | Someone came online or went offline |

### Shapes

```js
// Contact (and the `user` returned by login)
{ id: 2, username: 'rowan', name: 'Rowan Hart', phone: '+1 555 0102', about: 'At the gym 🏋️',
  avatarColor: '#F2A900', lastSeenAt: 1764405000000, online: true }

// Message (timestamps are ms since epoch; null = not yet)
{ id: 42, conversationId: 1, senderId: 2, text: 'Hello!',
  createdAt: 1764405000000, deliveredAt: 1764405000100, readAt: null }
```

**Tick rules** (for messages you sent): `deliveredAt` null = ✓, `deliveredAt` set = ✓✓, `readAt` set = coloured ✓✓.

## Structure

```
server/
├── src/
│   ├── index.js              # Entry: DB check, start, graceful shutdown
│   ├── createServer.js       # HTTP + Socket.IO + token check on connect
│   ├── auth.js               # bcrypt hashing, JWT tokens, wrong-password limiter
│   ├── authRoutes.js         # /api/auth/signup, /api/auth/login, /api/me
│   ├── config.js             # Settings from environment variables
│   ├── presence.js           # Who is online (in memory)
│   ├── validation.js         # Id, message, username, password and name checks
│   ├── db/
│   │   ├── pool.js           # PostgreSQL connection pool + transactions
│   │   ├── migrate.js        # Create database, run migrations
│   │   ├── migrations/       # SQL schema files
│   │   ├── seed.js           # Dummy contacts and chats
│   │   └── cli.js            # npm run db:setup / db:reset
│   ├── repositories/         # All SQL queries (users, conversations, messages)
│   └── handlers/             # Socket.IO events (contacts, chats, messages, presence)
└── test/                     # Unit + PostgreSQL + Socket.IO integration tests
```
