import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';

export const APP_ID = 'kor-idol-draft-2026';

export const firebaseConfig = {
  apiKey: 'AIzaSyC7IevHfPib4oSjK8UhKfSuekQXeaHlGlw',
  authDomain: 'kor-g-idol-draft.firebaseapp.com',
  projectId: 'kor-g-idol-draft',
  storageBucket: 'kor-g-idol-draft.firebasestorage.app',
  messagingSenderId: '648686613776',
  appId: '1:648686613776:web:2aecf04fa54af0cc5a6195',
  measurementId: 'G-54HWYT8ZDV'
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Firestore Path Helpers (aligned with deployed security rules)
 */
export const getLiveMasterDocRef = () =>
  doc(db, 'artifacts', APP_ID, 'public', 'data', 'kor_live_master', 'main');

export const getRoomDocRef = (roomCode) =>
  doc(
    db,
    'artifacts',
    APP_ID,
    'public',
    'data',
    'fmk_draft_rooms',
    String(roomCode || '').trim().toUpperCase()
  );

export const getUserBackupDocRef = (uid) =>
  doc(db, 'artifacts', APP_ID, 'users', uid, 'backups', 'photos');

/**
 * Ensures Firebase Anonymous Auth session
 */
export function ensureAnonymousAuth() {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        unsubscribe();
        resolve(user);
      } else {
        try {
          const cred = await signInAnonymously(auth);
          unsubscribe();
          resolve(cred.user);
        } catch (err) {
          console.warn('[KOR Firebase] Anonymous sign-in fallback:', err?.message || err);
          unsubscribe();
          resolve(null);
        }
      }
    });
  });
}

/**
 * Subscribe to live master photo/text-style metadata
 */
export function subscribeLiveMaster(onData, onError) {
  const ref = getLiveMasterDocRef();
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data());
      } else {
        onData({
          photos: {},
          textModes: {},
          textThemes: {},
          songBottoms: {},
          photoPositions: {},
          updatedAt: null
        });
      }
    },
    (err) => {
      console.warn('[KOR Firebase] Live master subscription error:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

/**
 * Publish live master photo/text-style metadata
 */
export async function publishLiveMaster(payload, uid = 'admin') {
  const ref = getLiveMasterDocRef();
  await setDoc(
    ref,
    {
      photos: payload.photos || {},
      textModes: payload.textModes || {},
      textThemes: payload.textThemes || {},
      songBottoms: payload.songBottoms || {},
      photoPositions: payload.photoPositions || {},
      updatedBy: uid || 'admin',
      updatedAt: serverTimestamp(),
      clientUpdatedAt: Date.now()
    },
    { merge: true }
  );
}

/**
 * Save user personal backup
 */
export async function saveUserPhotoBackup(uid, payload) {
  if (!uid) return;
  const ref = getUserBackupDocRef(uid);
  await setDoc(
    ref,
    {
      photos: payload.photos || {},
      textModes: payload.textModes || {},
      textThemes: payload.textThemes || {},
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

/**
 * Create or overwrite an online multiplayer room
 */
export async function createOnlineRoom(roomCode, roomState) {
  const ref = getRoomDocRef(roomCode);
  await setDoc(ref, {
    ...roomState,
    roomCode: String(roomCode).toUpperCase(),
    updatedAt: serverTimestamp(),
    clientUpdatedAt: Date.now()
  });
}

/**
 * Fetch an online room once
 */
export async function fetchOnlineRoom(roomCode) {
  const ref = getRoomDocRef(roomCode);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/**
 * Update online room fields
 */
export async function updateOnlineRoom(roomCode, partial) {
  const ref = getRoomDocRef(roomCode);
  await updateDoc(ref, {
    ...partial,
    updatedAt: serverTimestamp(),
    clientUpdatedAt: Date.now()
  });
}

/**
 * Subscribe to an online multiplayer room
 */
export function subscribeOnlineRoom(roomCode, onData, onError) {
  const ref = getRoomDocRef(roomCode);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => {
      console.warn('[KOR Firebase] Room subscription error:', err?.message || err);
      if (onError) onError(err);
    }
  );
}
