# 🌻 i-chat

A simple React Native chat app with a clean white and yellow look.

A Node.js + Socket.IO server delivers messages live to everyone in a room.

> **In progress:** i-chat is becoming a one-to-one messenger with contacts stored in PostgreSQL. The **server is done (Day 5)**; the app screens follow on Day 6. Until then, the app (built for rooms) can't talk to the new server.

## Features

- Enter a display name to start chatting
- Live chat rooms powered by Socket.IO
- Chat list showing each room's latest message, time and how many people are online
- Message history when you open a room
- Chat screen with message bubbles (yours on the right, others on the left)
- "Who's online" bar in each room
- Connection banner, automatic reconnection, and re-joining the room after reconnecting
- Message input that stays above the keyboard and keeps your text if sending fails
- Sunflower app icon and splash screen

## Tech stack

| Part | Technology |
|---|---|
| Mobile app | [Expo](https://expo.dev) (SDK 58), React Native, JavaScript |
| Navigation | [React Navigation](https://reactnavigation.org) native stack |
| State | React Context (current user, socket connection) |
| Real-time client | [socket.io-client](https://socket.io/docs/v4/client-api/) |
| Server | Node.js + [Socket.IO](https://socket.io) (see [server/README.md](server/README.md)) |
| Database | [PostgreSQL](https://www.postgresql.org) via [`pg`](https://node-postgres.com) |

## Project structure

```
Mobile-app-project/
├── mobile/                  # Expo app
│   ├── App.js               # App entry: providers + navigator
│   ├── app.json             # Expo config (name, icon, splash)
│   ├── assets/              # Sunflower icon, splash, favicon
│   └── src/
│       ├── config.js        # Chat server URL
│       ├── components/      # Reusable UI (buttons, avatar, bubbles, input, banner)
│       ├── context/         # UserContext (username), SocketContext (connection)
│       ├── hooks/           # useRooms, useChatRoom
│       ├── navigation/      # Stack navigator
│       ├── services/        # socketRequest (send an event and wait for the reply)
│       ├── screens/         # Welcome, ChatList, Chat
│       ├── theme/           # Colors, spacing, typography
│       └── utils/           # Time formatting helpers
└── server/                  # Node.js + Socket.IO chat server
    ├── src/                 # Server code (handlers, repositories, db, validation)
    └── test/                # Unit + integration tests
```

## Getting started

### Requirements

- [Node.js](https://nodejs.org) 22.9 or newer
- [PostgreSQL](https://www.postgresql.org/download/) running locally (tested with 18)
- The **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)), or an iOS Simulator / Android Emulator

Start the **server first**, then the app, in two terminals.

### 1. Run the server

```bash
cd server
npm install
cp .env.example .env    # set PGPASSWORD to your PostgreSQL password
npm run db:setup        # creates the database + dummy contacts (first time only)
npm run dev
```

The server runs on `http://localhost:3000`. See [server/README.md](server/README.md) for settings and the list of Socket.IO events.

### 2. Run the app

```bash
cd mobile
npm install
npx expo start
```

Then:

- **Phone:** scan the QR code with Expo Go (Android) or the Camera app (iOS)
- **iOS Simulator:** press `i`
- **Android Emulator:** press `a`

> Expo Go shows the app icon instead of the custom splash screen. To see the real splash screen, make a development or production build.

### How the app finds the server

You don't need to configure anything for local development. The app connects to port `3000` on the same computer that runs `npx expo start`. This works for:

- a phone on the **same Wi-Fi** as your computer
- the iOS Simulator
- the Android Emulator

To use a different server, copy `mobile/.env.example` to `mobile/.env.local`, set `EXPO_PUBLIC_SERVER_URL`, and restart `npx expo start`:

```bash
EXPO_PUBLIC_SERVER_URL=http://192.168.1.10:3000
```

**Troubleshooting "Connecting to chat server…"**

- Check that the server is running: open `http://<your-computer-ip>:3000/health` in your phone's browser. It should show `{"status":"ok"}`.
- Make sure the phone and computer are on the same Wi-Fi network. Some public or office networks block devices from talking to each other.
- If macOS asks whether to allow incoming connections for `node`, choose **Allow**.
- `npx expo start --tunnel` only forwards the app, not the chat server. Set `EXPO_PUBLIC_SERVER_URL` when using a tunnel.

## Screens

1. **Welcome:** type your name (2–20 characters) and tap *Start chatting*. This connects you to the server.
2. **Chats:** live list of rooms. Pull down to refresh. Tap *Log out* in the header to disconnect and change your name.
3. **Chat room:** recent history, live messages and who's online.

Try it with two devices (or a phone and a simulator) using different names in the same room.

## Theme

All colors live in [`mobile/src/theme/index.js`](mobile/src/theme/index.js):

| Name | Color | Used for |
|---|---|---|
| `background` | `#FFFFFF` | Screen backgrounds |
| `primary` | `#FFC93C` | Header, buttons, your message bubbles |
| `primaryDark` | `#F2A900` | Pressed states |
| `surface` | `#FFFBEA` | Inputs, other people's message bubbles |
| `accent` | `#6B3E1E` | Avatar letters, names, links |

## Roadmap

- [x] **Day 1:** Project setup, theme, sunflower icon, stack navigation
- [x] **Day 2:** Welcome, chat list and chat screens with sample data
- [x] **Day 3:** Node.js + Socket.IO server (rooms, live messages, message history)
- [x] **Day 4:** Connect the app to the server (live rooms, messages, online users, reconnection)
- [x] **Day 5:** One-to-one chat server with PostgreSQL: dummy contacts, chat list, unread counts, read receipts, typing, last seen
- [ ] **Day 6:** WhatsApp-style app screens: pick a contact, chats, contact list, search, ticks, typing

## Limitations

- **No accounts:** your name is just a label. Two people can use the same name, and both will see those messages as their own.
- Your name is forgotten when the app restarts.
- The server uses plain `http://`. That's fine for local development, but a real deployment needs HTTPS (`wss://`).

## Ideas for later

- Save the username on the device
- Keep messages in a database
- Typing indicators and read receipts
- User accounts and private messages
