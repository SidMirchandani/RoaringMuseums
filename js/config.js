// ─────────────────────────────────────────────────────────────
//  EDIT ME - settings for The Roaring Society museum
// ─────────────────────────────────────────────────────────────
window.MUSEUM_CONFIG = {
  // 1) Paste your Firebase web config here (Firebase console → Project settings → Your apps → Web).
  //    Leave apiKey empty to run in solo mode (no multiplayer, tokens saved only on this computer).
  firebase: {
    apiKey: 'AIzaSyBCiyfTVrnk-oE4BhfZV1rnnjyZzVvRLP4',
    authDomain: 'roaring-society.firebaseapp.com',
    databaseURL: 'https://roaring-society-default-rtdb.firebaseio.com',
    projectId: 'roaring-society',
    appId: '1:869845723209:web:9092be8b2eb4762f39f798',
  },

  // 2) Team C names for the credits wall.
  //    Add a role (Captain, Tech Geek, Researcher, Secretary) to each person if you want it shown.
  team: [
    { role: 'Captain', name: 'Siddharth Mirchandani' },
    { role: 'Tech Geek', name: 'Aarav Kumar' },
    { role: 'Researcher', name: 'Manroop Khabra' },
    { role: 'Secretary', name: 'Malvika Mishra' },
  ],

  // 4) Optional: restrict visitor names to a list (e.g. your class roster). Empty = anyone can type a name.
  allowedNames: [],
};
