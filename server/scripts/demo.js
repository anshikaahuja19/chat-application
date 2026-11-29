// Walks through every chat feature against a RUNNING server, acting as two
// (then three) dummy contacts, and prints what each person sees.
//
//   npm run dev            (terminal 1)
//   npm run demo           (terminal 2)
//
// Note: it sends real messages, which are saved in your dev database.
// Run `npm run db:reset` afterwards for a clean slate.
import { io } from 'socket.io-client';

const URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 3000}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const time = (ms) => (ms ? new Date(ms).toLocaleTimeString() : '-');
const ticks = (m) => (m.readAt ? '✓✓ (read)' : m.deliveredAt ? '✓✓ (delivered)' : '✓ (sent)');

let step = 0;
const title = (text) => console.log(`\n\x1b[33m${++step}. ${text}\x1b[0m`);
const say = (who, text) => console.log(`   ${who.padEnd(6)} │ ${text}`);

async function login(user) {
  const socket = io(URL, { auth: { userId: user.id }, transports: ['websocket'], forceNew: true });
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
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

  title('Login screen: GET /api/users');
  const res = await fetch(`${URL}/api/users`).catch(() => null);
  if (!res?.ok) throw new Error(`Server not reachable at ${URL}. Is \`npm run dev\` running?`);
  const { users } = await res.json();
  const names = Object.fromEntries(users.map((u) => [u.id, u.name.split(' ')[0]]));
  users.forEach((u) => console.log(`   #${u.id} ${u.name.padEnd(14)} ${u.about}`));
  const byName = (n) => users.find((u) => u.name.startsWith(n));
  const [daisyUser, rowanUser, zoeUser] = [byName('Daisy'), byName('Rowan'), byName('Zoe')];

  title('Daisy logs in and sees her chat list');
  const daisy = await login(daisyUser);
  listen(daisy, 'Daisy', names);
  const { chats } = await daisy.emitWithAck('chats:list');
  for (const c of chats) {
    const badge = c.unreadCount ? ` 🔴 ${c.unreadCount} unread` : '';
    say('Daisy', `${c.contact.name.padEnd(14)} "${c.lastMessage.text.slice(0, 35)}"${badge}`);
  }

  title('Rowan comes online (Daisy is told)');
  const rowan = await login(rowanUser);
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
  const zoe = await login(zoeUser);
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
