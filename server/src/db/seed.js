import { hashPassword } from '../auth.js';
import { withTransaction } from './pool.js';

// Every dummy contact logs in with their username (e.g. "daisy") and this
// password. It's for local testing only; never use it on a real server.
export const DEMO_PASSWORD = 'sunflower123';

// Dummy contacts. Phone numbers use the 555-01xx range, which is reserved
// for fiction, so they can never belong to a real person.
export const SEED_USERS = [
  { username: 'daisy', name: 'Daisy Bloom', phone: '+1 555 0101', about: 'Sunshine enthusiast ☀️', avatarColor: '#FFC93C' },
  { username: 'rowan', name: 'Rowan Hart', phone: '+1 555 0102', about: 'At the gym 🏋️', avatarColor: '#F2A900' },
  { username: 'kai', name: 'Kai Moreno', phone: '+1 555 0103', about: 'Available', avatarColor: '#E07A5F' },
  { username: 'priya', name: 'Priya Sharma', phone: '+1 555 0104', about: 'Busy building things 🛠️', avatarColor: '#81B29A' },
  { username: 'leo', name: 'Leo Park', phone: '+1 555 0105', about: 'Coffee first ☕', avatarColor: '#3D85C6' },
  { username: 'mia', name: 'Mia Chen', phone: '+1 555 0106', about: 'Travelling ✈️', avatarColor: '#B565A7' },
  { username: 'omar', name: 'Omar Haddad', phone: '+1 555 0107', about: 'Battery about to die 🔋', avatarColor: '#6B3E1E' },
  { username: 'zoe', name: 'Zoe Williams', phone: '+1 555 0108', about: '🌻🌻🌻', avatarColor: '#F4A261' },
];

// Sample conversations: [from, to, text, minutesAgo, read?]
// Unread ones give some chats an unread badge out of the box.
const SEED_MESSAGES = [
  ['Rowan Hart', 'Daisy Bloom', 'Hey Daisy! Are we still on for the garden market?', 1500, true],
  ['Daisy Bloom', 'Rowan Hart', 'Yes! Saturday at 10 🌻', 1490, true],
  ['Rowan Hart', 'Daisy Bloom', 'Perfect. I will bring the tote bags', 1485, true],
  ['Rowan Hart', 'Daisy Bloom', 'Also, did you see the new sunflower seeds they have?', 12, false],
  ['Rowan Hart', 'Daisy Bloom', 'Giant ones, apparently 3 metres tall 😄', 11, false],

  ['Daisy Bloom', 'Kai Moreno', 'Movie night this week?', 300, true],
  ['Kai Moreno', 'Daisy Bloom', 'Sure, Friday works for me', 290, true],
  ['Daisy Bloom', 'Kai Moreno', 'Great, I will book the tickets', 285, true],

  ['Priya Sharma', 'Daisy Bloom', 'Can you review my presentation slides later?', 60, false],

  ['Leo Park', 'Rowan Hart', 'Coffee tomorrow morning?', 2900, true],
  ['Rowan Hart', 'Leo Park', 'Only if it is before the gym 😅', 2880, true],

  ['Mia Chen', 'Kai Moreno', 'Landed safely! ✈️', 45, true],
  ['Kai Moreno', 'Mia Chen', 'Welcome back! How was the trip?', 40, false],

  ['Omar Haddad', 'Priya Sharma', 'Charging my phone, will call you in 5', 20, true],
  ['Priya Sharma', 'Omar Haddad', 'No worries 👍', 18, true],

  ['Zoe Williams', 'Daisy Bloom', 'Look at my balcony garden 🌻', 4400, true],
  ['Daisy Bloom', 'Zoe Williams', 'Wow, it looks amazing!', 4380, true],
];

// Wipes all chat data and inserts the dummy contacts and messages.
export async function seed(pool) {
  // one hash shared by all dummy users (hashing is deliberately slow)
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  return withTransaction(pool, async (client) => {
    await client.query('TRUNCATE messages, conversations, users RESTART IDENTITY CASCADE');

    const ids = new Map();
    for (const u of SEED_USERS) {
      const { rows } = await client.query(
        `INSERT INTO users (username, password_hash, name, phone, about, avatar_color, last_seen_at)
         VALUES ($1, $2, $3, $4, $5, $6, now() - (random() * interval '3 hours'))
         RETURNING id`,
        [u.username, passwordHash, u.name, u.phone, u.about, u.avatarColor],
      );
      ids.set(u.name, rows[0].id);
    }

    const conversationIds = new Map();
    const conversationFor = async (a, b) => {
      const [low, high] = [ids.get(a), ids.get(b)].sort((x, y) => x - y);
      const key = `${low}:${high}`;
      if (!conversationIds.has(key)) {
        const { rows } = await client.query(
          'INSERT INTO conversations (user_a_id, user_b_id) VALUES ($1, $2) RETURNING id',
          [low, high],
        );
        conversationIds.set(key, rows[0].id);
      }
      return conversationIds.get(key);
    };

    for (const [from, to, text, minutesAgo, read] of SEED_MESSAGES) {
      const conversationId = await conversationFor(from, to);
      await client.query(
        `INSERT INTO messages (conversation_id, sender_id, text, created_at, delivered_at, read_at)
         VALUES ($1, $2, $3,
                 now() - make_interval(mins => $4),
                 now() - make_interval(mins => $4) + interval '2 seconds',
                 CASE WHEN $5 THEN now() - make_interval(mins => $4) + interval '1 minute' END)`,
        [conversationId, ids.get(from), text, minutesAgo, read],
      );
    }

    return { users: SEED_USERS.length, conversations: conversationIds.size, messages: SEED_MESSAGES.length };
  });
}
