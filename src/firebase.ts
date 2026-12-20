import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if browser restricts persistence in private browsing
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function syncUserProfileToFirestore(user: User): Promise<void> {
  const uid = user.uid;
  if (!uid || !/^[a-zA-Z0-9_\-]+$/.test(uid)) return;

  const userRef = doc(db, 'users', uid);
  const providerId = user.providerData?.[0]?.providerId;
  const provider: 'google' | 'password' | 'anonymous' = user.isAnonymous
    ? 'anonymous'
    : providerId === 'google.com'
    ? 'google'
    : 'password';

  const displayName = (
    user.displayName ||
    (user.email ? user.email.split('@')[0] : '') ||
    (user.isAnonymous ? 'Guest User' : 'Smart Meal User')
  ).slice(0, 100);

  const payload: Record<string, unknown> = {
    uid: uid.slice(0, 128),
    displayName,
    provider,
    isGuest: Boolean(user.isAnonymous),
    lastLoginAt: serverTimestamp(),
  };

  if (user.email) {
    payload.email = user.email.slice(0, 150);
  }
  if (user.photoURL) {
    payload.photoURL = user.photoURL.slice(0, 500);
  }

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          ...payload,
          createdAt: existingSnap.data().createdAt || serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    // Non-fatal if user is offline or Firestore rule blocks an unverified edge case; log cleanly
    if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }
}
