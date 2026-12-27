/**
 * VentureBridge — Firebase Integration Configuration
 *
 * Dual-mode architecture:
 *   1. By default, `enabled` is false so the application runs immediately with a
 *      fully interactive localStorage persistence layer (zero setup required).
 *   2. To connect a live Firebase project (Auth + Cloud Firestore):
 *      - Create a project at https://console.firebase.google.com/
 *      - Enable Email/Password Authentication and Cloud Firestore
 *      - Deploy `firestore.rules`
 *      - Paste your Firebase Web App credentials below and set `enabled: true`
 */

export const FIREBASE_CONFIG = {
  enabled: false,
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export function isFirebaseConfigured() {
  return (
    FIREBASE_CONFIG.enabled === true &&
    typeof FIREBASE_CONFIG.apiKey === 'string' &&
    FIREBASE_CONFIG.apiKey.length > 10 &&
    !FIREBASE_CONFIG.apiKey.startsWith('YOUR_') &&
    !FIREBASE_CONFIG.projectId.startsWith('YOUR_')
  );
}

let firebaseHandle = null;

/**
 * Dynamically initializes Firebase SDK v10 from Google CDN only when configured.
 * Fails gracefully back to local demo mode if offline or misconfigured.
 */
export async function initFirebase() {
  if (!isFirebaseConfigured()) {
    return { mode: 'local', auth: null, db: null };
  }
  if (firebaseHandle) return firebaseHandle;

  try {
    const [{ initializeApp }, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'),
    ]);

    const app = initializeApp(FIREBASE_CONFIG);
    firebaseHandle = {
      mode: 'firebase',
      auth: authMod.getAuth(app),
      db: fsMod.getFirestore(app),
      authMod,
      fsMod,
    };
    return firebaseHandle;
  } catch (err) {
    console.warn('[VentureBridge] Firebase CDN init failed, using local adapter:', err?.message);
    return { mode: 'local', auth: null, db: null, error: err?.message };
  }
}
