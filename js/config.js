// ─────────────────────────────────────────────────────────────
//  EDIT ME — settings for The Roaring Society museum
// ─────────────────────────────────────────────────────────────
window.MUSEUM_CONFIG = {
  // 1) Paste your Firebase web config here (Firebase console → Project settings → Your apps → Web).
  //    Leave apiKey empty to run in solo mode (no multiplayer, tokens saved only on this computer).
  firebase: {
    apiKey: '',
    authDomain: '',
    databaseURL: '',
    projectId: '',
    appId: '',
  },

  // 2) Link to your Canva presentation (opened from the kiosk in the lobby).
  canvaUrl: '',

  // 3) Team C names for the credits wall.
  //    Add a role (Captain, Tech Geek, Researcher, Secretary) to each person if you want it shown.
  team: [
    { role: '', name: 'Manroop Khabra' },
    { role: '', name: 'Aarav Kumar' },
    { role: '', name: 'Siddharth Mirchandani' },
    { role: '', name: 'Malvika Mishra' },
  ],

  // 4) Optional: restrict visitor names to a list (e.g. your class roster). Empty = anyone can type a name.
  allowedNames: [],
};
