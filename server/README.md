# 🌻 Sunflower Chat: Server

Real-time chat server for the Sunflower Chat app, built with Node.js and [Socket.IO](https://socket.io).

- Fixed chat rooms (`general`, `random`, `garden`)
- Live messages sent to everyone in a room
- Recent message history per room (kept in memory)
- List of who is online in each room
- All client input is validated

> Messages are stored **in memory only** and are lost when the server restarts.

## Run it

Requires Node.js 22.9 or newer.

```bash
cd server
npm install
npm run dev     # restarts automatically when you edit files
# or
npm start
```

The server listens on `http://localhost:3000`. Check that it's up:

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

### Settings

Copy `.env.example` to `.env` to change them. All are optional.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `HISTORY_LIMIT` | `100` | Messages kept per room |
| `CORS_ORIGIN` | `*` | Allowed browser origins (native apps are not affected) |

### Tests

```bash
npm test
```

Uses Node's built-in test runner. The socket tests start a real server on a random port and connect real Socket.IO clients.

## Socket.IO events

### Connecting

The client must send a username (2–20 characters) when it connects, or the connection is refused:

```js
import { io } from 'socket.io-client';
const socket = io('http://<server-ip>:3000', { auth: { username: 'Daisy' } });
```

### Client → server

Every event replies through a Socket.IO acknowledgement: `{ ok: true, ... }` on success or `{ ok: false, error }` on failure.

| Event | Payload | Reply |
|---|---|---|
| `rooms:list` | none | `{ ok, rooms: [{ id, name, description, lastMessage, onlineCount }] }` |
| `room:join` | `{ roomId }` | `{ ok, history: Message[], users: string[] }` |
| `room:leave` | `{ roomId }` | `{ ok }` |
| `message:send` | `{ roomId, text }` | `{ ok, message }` (you must join the room first) |

```js
const { ok, history } = await socket.emitWithAck('room:join', { roomId: 'general' });
await socket.emitWithAck('message:send', { roomId: 'general', text: 'Hello!' });
```

### Server → client

| Event | Payload | When |
|---|---|---|
| `message:new` | `Message` | Someone (including you) sent a message to a room you are in |
| `room:users` | `{ roomId, users: string[] }` | Someone joined, left or disconnected |

### Message shape

```js
{
  id: 'c1f6…',          // UUID
  roomId: 'general',
  user: 'Daisy',
  text: 'Hello!',
  createdAt: 1764230400000 // ms since epoch
}
```

## Structure

```
server/
├── src/
│   ├── index.js            # Entry point: start server, logging, graceful shutdown
│   ├── createServer.js     # HTTP server (/health) + Socket.IO + username check
│   ├── config.js           # Settings from environment variables
│   ├── validation.js       # Username / room / message checks
│   ├── data/rooms.js       # The fixed room list
│   ├── store/messageStore.js  # In-memory message history
│   └── handlers/           # Socket.IO event handlers (rooms, messages)
└── test/                   # node:test unit + integration tests
```
