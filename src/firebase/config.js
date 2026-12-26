import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut
} from 'firebase/auth';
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
export const ADMIN_EMAIL = 'taehun5672@gmail.com';

export function isVerifiedAdminUser(user) {
  if (!user || user.isAnonymous || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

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
 * Ensures Firebase Auth session (preserves verified Admin Google login, or signs in Anonymously for players).
 * Also rejects & boots any non-admin non-anonymous Google account back to anonymous player mode.
 */
export function subscribeAuthSession(onUserChange, onAdminRejected) {
  // Handle redirect return (for mobile browsers where popup falls back to redirect)
  getRedirectResult(auth)
    .then(async (cred) => {
      if (cred?.user && !cred.user.isAnonymous && !isVerifiedAdminUser(cred.user)) {
        await signOut(auth).catch(() => {});
        await signInAnonymously(auth).catch(() => {});
        if (onAdminRejected) {
          onAdminRejected('⛔ 지정된 관리자 계정만 로그인할 수 있습니다.');
        }
      }
    })
    .catch((err) => {
      if (err?.code && err.code !== 'auth/popup-closed-by-user') {
        console.warn('[KOR Firebase] Redirect auth error:', err?.message || err);
      }
    });

  let signingInAnon = false;
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (!user.isAnonymous && !isVerifiedAdminUser(user)) {
        // Never allow an unauthorized Google account to stay signed in
        await signOut(auth).catch(() => {});
        if (onAdminRejected) {
          onAdminRejected('⛔ 지정된 관리자 계정만 로그인할 수 있습니다.');
        }
        return;
      }
      onUserChange(user);
    } else if (!signingInAnon) {
      signingInAnon = true;
      try {
        const cred = await signInAnonymously(auth);
        onUserChange(cred.user);
      } catch (err) {
        console.warn('[KOR Firebase] Anonymous sign-in fallback:', err?.message || err);
        onUserChange(null);
      } finally {
        signingInAnon = false;
      }
    }
  });
}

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
 * Admin-Only Google Sign-In (verifies exact ADMIN_EMAIL; immediately boots unauthorized accounts)
 */
export async function signInAsAdminWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    if (!isVerifiedAdminUser(cred.user)) {
      await signOut(auth).catch(() => {});
      await signInAnonymously(auth).catch(() => {});
      throw new Error('⛔ 관리자 권한이 없는 Google 계정입니다.');
    }
    return cred.user;
  } catch (err) {
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return null;
    }
    if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
      throw new Error('로그인이 취소되었습니다.');
    }
    if (err?.code === 'auth/unauthorized-domain') {
      throw new Error('Firebase 콘솔의 승인된 도메인(Authorized domains)에 현재 주소를 추가해 주세요.');
    }
    if (err?.code === 'auth/operation-not-allowed') {
      throw new Error('Firebase 콘솔 → Authentication에서 Google 로그인을 활성화해 주세요.');
    }
    throw err;
  }
}

/**
 * Sign out from Admin Google account and seamlessly return to Anonymous player session
 */
export async function signOutAdminToGuest() {
  await signOut(auth).catch(() => {});
  try {
    const cred = await signInAnonymously(auth);
    return cred.user;
  } catch {
    return null;
  }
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
