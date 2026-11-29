// Walks through every chat feature against a RUNNING server, acting as two
// (then three) dummy contacts, and prints what each person sees.
//
//   npm run dev            (terminal 1)
//   npm run demo           (terminal 2)
//
// Note: it sends real messages, which are saved in your dev database.
// Run `npm run db:reset` afterwards for a clean slate.
import { io } from 'socket.io-client';

const PASSWORD = process.env.DEMO_PASSWORD || 'sunflower123'; // the seeded demo password
const URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 3000}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const time = (ms) => (ms ? new Date(ms).toLocaleTimeString() : '-');
const ticks = (m) => (m.readAt ? '✓✓ (read)' : m.deliveredAt ? '✓✓ (delivered)' : '✓ (sent)');

let step = 0;
const title = (text) => console.log(`\n\x1b[33m${++step}. ${text}\x1b[0m`);
const say = (who, text) => console.log(`   ${who.padEnd(6)} │ ${text}`);

// Logs in over HTTP like the app does, then connects with the token.
async function login(username) {
  const res = await fetch(`${URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: PASSWORD }),
  }).catch(() => null);
  if (!res) throw new Error(`Server not reachable at ${URL}. Is \`npm run dev\` running?`);
  const body = await res.json();
  if (!res.ok) throw new Error(`Login as ${username} failed: ${body.error} (try \`npm run db:reset\`)`);

  const socket = io(URL, { auth: { token: body.token }, transports: ['websocket'], forceNew: true });
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return { socket, user: body.user };
}

// Prints everything the server pushes to this person.
function listen(socket, who, names) {
  socket.on('presence', (p) =>
    say(who, `👀 ${names[p.userId]} is ${p.online ? 'online' : `offline (last seen ${time(p.lastSeenAt)})`}`),
  );
  socket.on('typing', (t) => say(who, `✍️  ${names[t.userId]} ${t.isTyping ? 'is typing…' : 'stopped typing'}`));
  socket.on('message:new', (m) => say(who, `💬 new message from ${names[m.senderId]}: "${m.text}"`));
  socket.on('message:status', (s) =>
    say(who, `${s.readAt ? '🔵 ✓✓ read' : '☑️  ✓✓ delivered'}: ${s.messageIds.length} message(s) in chat #${s.conversationId}`),
  );
}

async function main() {
  console.log(`🌻 i-chat demo against ${URL}`);

  title('Daisy, Rowan and Zoe log in with username + password');
  const daisyLogin = await login('daisy');
  const daisy = daisyLogin.socket;
  const { contacts } = await daisy.emitWithAck('contacts:list');
  const people = [daisyLogin.user, ...contacts];
  const names = Object.fromEntries(people.map((u) => [u.id, u.name.split(' ')[0]]));
  const byName = (n) => people.find((u) => u.name.startsWith(n));
  const [rowanUser, zoeUser] = [byName('Rowan'), byName('Zoe')];
  say('Daisy', `logged in as @${daisyLogin.user.username}; ${contacts.length} contacts`);

  title('Daisy sees her chat list');
  listen(daisy, 'Daisy', names);
  const { chats } = await daisy.emitWithAck('chats:list');
  for (const c of chats) {
    const badge = c.unreadCount ? ` 🔴 ${c.unreadCount} unread` : '';
    say('Daisy', `${c.contact.name.padEnd(14)} "${c.lastMessage.text.slice(0, 35)}"${badge}`);
  }

  title('Rowan comes online (Daisy is told)');
  const { socket: rowan } = await login('rowan');
  listen(rowan, 'Rowan', names);
  await wait(300);

  title('Daisy opens her chat with Rowan: history loads, unread turn to read');
  const { chat, messages } = await daisy.emitWithAck('chat:open', { contactId: rowanUser.id });
  say('Daisy', `chat #${chat.id} with ${chat.contact.name}, ${chat.contact.online ? 'online' : 'offline'}`);
  messages.slice(-3).forEach((m) => say('Daisy', `  ${names[m.senderId]}: ${m.text}`));
  await wait(300);

  title('Daisy types… then sends a message');
  daisy.emit('typing', { conversationId: chat.id, isTyping: true });
  await wait(600);
  daisy.emit('typing', { conversationId: chat.id, isTyping: false });
  const { message } = await daisy.emitWithAck('message:send', {
    conversationId: chat.id,
    text: 'Haha, 3 metres! We need those 🌻',
  });
  say('Daisy', `sent, ticks: ${ticks(message)}  (Rowan is online, so delivered instantly)`);
  await wait(300);

  title('Rowan reads it (Daisy gets blue ticks)');
  await rowan.emitWithAck('messages:read', { conversationId: chat.id });
  await wait(300);

  title('Daisy messages Zoe, who is offline: single tick');
  const zoeChat = await daisy.emitWithAck('chat:open', { contactId: zoeUser.id });
  const toZoe = await daisy.emitWithAck('message:send', {
    conversationId: zoeChat.chat.id,
    text: 'Are you coming to the market on Saturday?',
  });
  say('Daisy', `sent, ticks: ${ticks(toZoe.message)}`);

  title('Zoe comes online: the message becomes delivered');
  const { socket: zoe } = await login('zoe');
  listen(zoe, 'Zoe', names);
  await wait(400);

  title('Rowan goes offline (Daisy sees "last seen")');
  rowan.disconnect();
  await wait(400);

  title('Privacy: Zoe tries to post in Daisy & Rowan\'s chat');
  const blocked = await zoe.emitWithAck('message:send', { conversationId: chat.id, text: 'sneaky' });
  say('Zoe', `server says: ${JSON.stringify(blocked)}`);

  daisy.disconnect();
  zoe.disconnect();
  console.log('\n✅ Demo finished. Messages were saved to your database (run `npm run db:reset` to undo).');
}

main().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  process.exit(1);
});
