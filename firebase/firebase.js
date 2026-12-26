// Firebase layer: sign-in and the cloud copy of a save. No game or page code in here.
// `npm run build:firebase` bundles this with the SDK into firebase.bundle.js, which the
// game loads on demand (see src/14b-cloud.js).
import { initializeApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, deleteUser, reauthenticateWithPopup, reauthenticateWithCredential, connectAuthEmulator
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp, connectFirestoreEmulator } from "firebase/firestore/lite";
import config from "./firebase-config.js";

export const ready = !!(config.apiKey && config.projectId && config.appId);
const app = ready ? initializeApp(config) : null, auth = app && getAuth(app), db = app && getFirestore(app);
if (ready && config.emulators) {                       // local testing only
  connectAuthEmulator(auth, config.emulators.auth, { disableWarnings: true });
  connectFirestoreEmulator(db, ...config.emulators.firestore);
}
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: "select_account" });
const save = uid => doc(db, "saves", uid);

/* ---- sign-in ---- */
export const watchUser = fn => onAuthStateChanged(auth, fn);
export const signInGoogle = () => signInWithPopup(auth, google);
export const signInEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signUpEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = email => sendPasswordResetEmail(auth, email);
export const logOut = () => signOut(auth);
export const usesPassword = user => user.providerData.some(p => p.providerId === "password");

/* ---- saves: one document per player at /saves/{uid} ---- */
export const saveGame = (uid, saveCode) => setDoc(save(uid), { code: saveCode, updatedAt: serverTimestamp() });
export async function loadGame(uid) {                  // the save code, or null if this player has none yet
  const d = await getDoc(save(uid));
  return d.exists() ? d.data().code : null;
}

/* Firebase wants a fresh sign-in before an account can be deleted, so ask for that first:
   nothing is erased unless it succeeds. */
export async function deleteAccount(password) {
  const user = auth.currentUser;
  if (usesPassword(user)) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  else await reauthenticateWithPopup(user, google);
  await deleteDoc(save(user.uid));
  await deleteUser(user);
}
