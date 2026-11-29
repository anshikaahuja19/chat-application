# 🌻 i-chat

A simple one-to-one messenger built with React Native, with a clean white and yellow sunflower look.

Contacts and messages are stored in PostgreSQL, and a Node.js + Socket.IO server delivers them live.

## Features

- **Sign up and log in** with a username and password, and **stay logged in** (token kept in the iOS Keychain or Android Keystore)
- 8 dummy contacts to test with (see [Demo accounts](#demo-accounts))
- **Chats:** your conversations, newest first, with a last-message preview, the time and 🔴 unread counts
- **Search** chats by name or message, and contacts by name or phone number
- **New chat** (✏️): start a conversation with any contact
- **One-to-one chat** with history, "Today" and "Yesterday" separators, and older messages loading as you scroll up
- **Read receipts:** ✓ sent, ✓✓ delivered, blue ✓✓ read
- **"typing…"**, a green online dot, and **"last seen today at 14:05"**
- Connection banner and automatic reconnection; your text is kept if sending fails
- Sunflower app icon and splash screen

## Tech stack

| Part | Technology |
|---|---|
| Mobile app | [Expo](https://expo.dev) (SDK 58), React Native, JavaScript |
| Navigation | [React Navigation](https://reactnavigation.org) native stack |
| State | React Context (session, socket connection, live chat list) |
| Accounts | bcrypt password hashing + JWT tokens on the server; [expo-secure-store](https://docs.expo.dev/versions/latest/sdk/securestore/) in the app |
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
│       ├── components/      # Avatar, chat/contact rows, bubbles, ticks, badge, search, input…
│       ├── context/         # SessionContext (who you are), SocketContext, ChatsContext (live chats)
│       ├── hooks/           # useChat (one conversation), useContacts
│       ├── navigation/      # Stack navigator
│       ├── services/        # api (HTTP), sessionStorage (Keychain), socketRequest
│       ├── screens/         # Login, Signup, Chats, Contacts (New chat), Chat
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
cp .env.example .env    # set PGPASSWORD and a random JWT_SECRET (see server/README.md)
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

## Deploy (server online + Android APK)

The server runs on [Render](https://render.com) with a [Neon](https://neon.tech) PostgreSQL database. The Android APK is built in the cloud with [EAS](https://docs.expo.dev/build/introduction/). All three have free tiers.

### 1. Database (Neon)
1. Create a Neon project, for example `i-chat`.
2. Open **Connection details** and note the **host**, **user**, **password** and **database** (usually `neondb`).

### 2. Server (Render)
1. Push this repo to GitHub. It can be private, and `.env` files are never pushed.
2. In Render, choose **New → Blueprint** and pick the repo. It reads [`render.yaml`](render.yaml).
3. Enter `PGHOST`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` from Neon. Everything else is preset, including a generated `JWT_SECRET`.
4. When it's live, open `https://<your-service>.onrender.com/health`. It should show `{"status":"ok"}`.

In production (`NODE_ENV=production`), the server creates the tables on start but **never adds the demo accounts**, so people sign up in the app. On the free plan the server sleeps when idle, and the first request afterwards takes about 30 seconds.

### 3. Android APK (EAS)
```bash
npm install -g eas-cli
cd mobile
eas login                  # free Expo account
eas init                   # links the project to your account (adds an id to app.json)
```
Set `EXPO_PUBLIC_SERVER_URL` in [`mobile/eas.json`](mobile/eas.json) to your Render URL, then:
```bash
eas build -p android --profile apk
```
When it finishes (about 10–20 minutes), EAS shows a link and QR code for the `.apk`. Download it, or open the link on an Android phone, then allow *Install unknown apps*.

To change the server later, edit `eas.json` and build again.

## Screens

1. **Log in** with your username and password, or **Create an account**. You stay logged in until you tap *Log out*.
2. **Chats:** your conversations with unread badges. Search at the top, pull down to refresh, ✏️ for a new chat, and *Log out* in the header.
3. **New chat:** search your contacts and tap one to open the chat.
4. **Chat:** messages with ticks. The header shows *online*, *typing…* or *last seen*.

### Try it with two phones

1. Run the app on two simulators: pick a second device in Xcode and press ⌘R again.
2. Log in as **daisy** on one and **rowan** on the other (password `sunflower123`), or sign up new accounts.
3. Daisy opens Rowan's chat. Rowan's messages get **blue ticks** on his phone.
4. Type on one phone and watch **"typing…"** appear on the other, both in the chat header and on the Chats list.
5. Send messages both ways: ✓✓ (delivered), then blue ✓✓ when the other person has the chat open.
6. Log out on one phone. The other shows **"last seen today at …"**.

Run `npm run db:reset` in `server/` at any time to go back to the original dummy chats. This also deletes accounts you signed up.

### Demo accounts

| Username | Name |
|---|---|
| `daisy` | Daisy Bloom |
| `rowan` | Rowan Hart |
| `kai` | Kai Moreno |
| `priya` | Priya Sharma |
| `leo` | Leo Park |
| `mia` | Mia Chen |
| `omar` | Omar Haddad |
| `zoe` | Zoe Williams |

All demo accounts use the password **`sunflower123`**. It's for local testing only.

## Theme

All colors live in [`mobile/src/theme/index.js`](mobile/src/theme/index.js):

| Name | Color | Used for |
|---|---|---|
| `background` | `#FFFFFF` | Screen backgrounds |
| `primary` | `#FFC93C` | Header, buttons, your message bubbles |
| `primaryDark` | `#F2A900` | Pressed states |
| `surface` | `#FFFBEA` | Inputs, other people's message bubbles |
| `accent` | `#6B3E1E` | Header links, "typing…", day separators |
| `tickRead` | `#3D85C6` | Blue ✓✓ once a message is read |
| `online` | `#4CAF50` | Online dot |

## Roadmap

- [x] **Day 1:** Project setup, theme, sunflower icon, stack navigation
- [x] **Day 2:** Welcome, chat list and chat screens with sample data
- [x] **Day 3:** Node.js + Socket.IO server (rooms, live messages, message history)
- [x] **Day 4:** Connect the app to the server (live rooms, messages, online users, reconnection)
- [x] **Day 5:** One-to-one chat server with PostgreSQL: dummy contacts, chat list, unread counts, read receipts, typing, last seen
- [x] **Day 6:** Messenger-style app screens: pick a contact, chats, new chat, search, ticks, typing, last seen
- [x] **Day 7:** Real accounts: sign up / log in with username + password (bcrypt + JWT), stay logged in with the Keychain
- [x] **Day 8:** Ready to deploy: production-safe database setup, Render blueprint, EAS APK build

## Limitations

- No password reset or account deletion yet, and logging out doesn't cancel the token on the server (it stops working after 30 days).
- Every user can see and message every other user (there's no friends list or blocking).
- Publishing on Google Play or the App Store also needs a privacy policy, in-app account deletion, and report/block for users.
- The server uses plain `http://`. That's fine for local development, but a real deployment needs HTTPS (`wss://`).

## Ideas for later

- Change password, edit profile, delete account
- Group chats, photos and voice notes
- Push notifications
