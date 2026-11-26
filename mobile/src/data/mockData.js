// Temporary sample data so the UI can be built before the server exists.
// On Day 4 this is replaced by data from the Socket.IO server.

const minutesAgo = (m) => Date.now() - m * 60 * 1000;

export const mockRooms = [
  { id: 'general', name: 'General', description: 'Say hi to everyone' },
  { id: 'random', name: 'Random', description: 'Anything goes' },
  { id: 'garden', name: 'Garden Club', description: 'Plants, seeds and sunshine' },
];

export const mockMessages = {
  general: [
    { id: 'g1', roomId: 'general', user: 'Daisy', text: 'Good morning everyone! ☀️', createdAt: minutesAgo(42) },
    { id: 'g2', roomId: 'general', user: 'Rowan', text: 'Morning! Who is around today?', createdAt: minutesAgo(30) },
    { id: 'g3', roomId: 'general', user: 'Daisy', text: 'Just testing the new chat app 🌻', createdAt: minutesAgo(5) },
  ],
  random: [
    { id: 'r1', roomId: 'random', user: 'Kai', text: 'Anyone watched a good movie lately?', createdAt: minutesAgo(180) },
  ],
  garden: [
    { id: 'p1', roomId: 'garden', user: 'Rowan', text: 'My sunflowers are taller than me now!', createdAt: minutesAgo(1440) },
    { id: 'p2', roomId: 'garden', user: 'Kai', text: 'Photos or it did not happen 😄', createdAt: minutesAgo(1400) },
  ],
};

export const getLastMessage = (roomId) => {
  const list = mockMessages[roomId] ?? [];
  return list[list.length - 1];
};
