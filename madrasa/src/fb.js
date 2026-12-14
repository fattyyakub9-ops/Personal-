import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { CONFIG } from './config.js';

// Local testing talks to the emulators; the real site talks to Firebase.
export const EMU = ['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('emu');
const cfg = EMU ? { apiKey: 'demo-key', authDomain: 'demo-halaqa.firebaseapp.com', projectId: 'demo-halaqa' } : CONFIG;

export const app = initializeApp(cfg);
export const auth = getAuth(app);
// Data is also kept on the device, so the app opens and records without internet; writes are sent when the connection returns.
export const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
if (EMU) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// A director creates a teacher's account without being signed out:
// the new account is made in a second, throw-away Firebase app.
export async function createAccount(email, password) {
  const sec = initializeApp(cfg, 'sec-' + Date.now());
  const a = getAuth(sec);
  if (EMU) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
  try {
    const cred = await createUserWithEmailAndPassword(a, email, password);
    const uid = cred.user.uid;
    await signOut(a);
    return uid;
  } finally {
    await deleteApp(sec);
  }
}
