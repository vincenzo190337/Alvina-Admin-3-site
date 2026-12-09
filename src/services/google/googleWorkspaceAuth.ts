/**
 * ALVINA — CLIENT-SIDE GOOGLE WORKSPACE OAUTH 2.0 HELPER (FIREBASE AUTH)
 * Stores Google OAuth access tokens strictly in JS memory per connected Google account.
 * Never persists access tokens into localStorage or server JSON database.
 */

import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

export const GOOGLE_WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

interface MemoryGoogleToken {
  email: string;
  displayName: string;
  photoURL?: string;
  accessToken: string;
  obtainedAt: number;
  expiresAt: number;
}

const memoryTokenRegistry = new Map<string, MemoryGoogleToken>();

function getOrInitFirebaseApp(): FirebaseApp {
  const existing = getApps();
  if (existing.length > 0) return existing[0];
  return initializeApp(firebaseConfig);
}

export interface GoogleConnectPopupResult {
  email: string;
  displayName: string;
  photoURL?: string;
  accessToken: string;
  scopes: string[];
}

export async function connectGoogleWorkspaceAccount(
  loginHintEmail?: string
): Promise<GoogleConnectPopupResult> {
  const app = getOrInitFirebaseApp();
  const auth = getAuth(app);

  const provider = new GoogleAuthProvider();
  GOOGLE_WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters({
    prompt: loginHintEmail ? 'consent' : 'select_account consent',
    ...(loginHintEmail ? { login_hint: loginHintEmail } : {}),
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;
  if (!accessToken) {
    throw new Error('Google did not return an OAuth access token. Please retry and accept Google Sheets & Drive permissions.');
  }

  const email = (result.user.email || loginHintEmail || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Google account email could not be verified from OAuth response.');
  }

  const entry: MemoryGoogleToken = {
    email,
    displayName: result.user.displayName || email,
    photoURL: result.user.photoURL || undefined,
    accessToken,
    obtainedAt: Date.now(),
    expiresAt: Date.now() + 50 * 60 * 1000, // Google OAuth access tokens typically valid ~60m; mark proactive window 50m
  };
  memoryTokenRegistry.set(email, entry);

  return {
    email: entry.email,
    displayName: entry.displayName,
    photoURL: entry.photoURL,
    accessToken: entry.accessToken,
    scopes: [...GOOGLE_WORKSPACE_SCOPES],
  };
}

export function getGoogleAccessToken(email?: string): string | null {
  if (!email) {
    const first = memoryTokenRegistry.values().next().value as MemoryGoogleToken | undefined;
    if (!first) return null;
    if (Date.now() > first.expiresAt) return null;
    return first.accessToken;
  }
  const key = email.trim().toLowerCase();
  const entry = memoryTokenRegistry.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) return null;
  return entry.accessToken;
}

export function hasActiveGoogleAccessToken(email?: string): boolean {
  return Boolean(getGoogleAccessToken(email));
}

export function forgetGoogleAccessToken(email: string): void {
  memoryTokenRegistry.delete(email.trim().toLowerCase());
}
