// Paste the values from Firebase console > Project settings > Your apps > Dragon Dash.
// They are public identifiers, not secrets: every Firebase website shows them to its visitors.
// What protects players' saves is firebase/firestore.rules, plus the authorized domains list.
// Until these are filled in, the game runs normally and simply hides the Sign in button.
export default {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};
