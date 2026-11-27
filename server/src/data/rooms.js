// Fixed list of chat rooms. Same ids as the app's mock data so the
// switch from sample data to the server is seamless.
export const ROOMS = Object.freeze([
  { id: 'general', name: 'General', description: 'Say hi to everyone' },
  { id: 'random', name: 'Random', description: 'Anything goes' },
  { id: 'garden', name: 'Garden Club', description: 'Plants, seeds and sunshine' },
]);

export const findRoom = (roomId) => ROOMS.find((room) => room.id === roomId);
