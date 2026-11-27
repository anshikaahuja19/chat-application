# 🌻 Sunflower Chat

A simple React Native chat app with a clean white and yellow look.

> **Status:** work in progress. The app UI runs on sample data and the Socket.IO server is ready. Connecting the two is next (see [Roadmap](#roadmap)).

## Features

- Enter a display name to start chatting
- List of chat rooms with the latest message and time
- Chat screen with message bubbles (yours on the right, others on the left)
- Message input that stays above the keyboard
- Sunflower app icon and splash screen

## Tech stack

| Part | Technology |
|---|---|
| Mobile app | [Expo](https://expo.dev) (SDK 58), React Native, JavaScript |
| Navigation | [React Navigation](https://reactnavigation.org) native stack |
| State | React Context (current user) |
| Server | Node.js + [Socket.IO](https://socket.io) (see [server/README.md](server/README.md)) |

## Project structure

```
Mobile-app-project/
├── mobile/                  # Expo app
│   ├── App.js               # App entry: providers + navigator
│   ├── app.json             # Expo config (name, icon, splash)
│   ├── assets/              # Sunflower icon, splash, favicon
│   └── src/
│       ├── components/      # Reusable UI (buttons, avatar, bubbles, input)
│       ├── context/         # UserContext (current username)
│       ├── data/            # Sample rooms and messages
│       ├── navigation/      # Stack navigator
│       ├── screens/         # Welcome, ChatList, Chat
│       ├── theme/           # Colors, spacing, typography
│       └── utils/           # Time formatting helpers
└── server/                  # Node.js + Socket.IO chat server
    ├── src/                 # Server code (handlers, store, validation)
    └── test/                # Unit + integration tests
```

## Getting started

### Requirements

- [Node.js](https://nodejs.org) 22.9 or newer
- The **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)), or an iOS Simulator / Android Emulator

### Run the server

```bash
cd server
npm install
npm run dev
```

The server runs on `http://localhost:3000`. See [server/README.md](server/README.md) for settings and the list of Socket.IO events.

### Run the app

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

## Screens

1. **Welcome:** type your name (2–20 characters) and tap *Start chatting*.
2. **Chats:** pick a room. Tap *Log out* in the header to change your name.
3. **Chat room:** read messages and send your own.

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
- [ ] **Day 4:** Connect the app to the server and polish

## Limitations (for now)

- The app still uses sample data; it is not connected to the server yet. *(Day 4)*
- Messages you send disappear when you leave the chat room. *(Day 4)*
- Your name is forgotten when the app restarts.
- The server keeps messages in memory only, so they are lost when it restarts.
