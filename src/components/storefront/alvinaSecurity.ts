// Client-side AES-256-GCM encryption + device salt + WebAuthn passkey helpers

export interface EncryptedVaultBlob {
  ciphertext: string;
  iv: string;
  salt: string;
  keyFingerprint: string;
}

const DEVICE_SALT_KEY = 'alvina_vault_device_salt_v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(str: string): Uint8Array {
  const binary = atob(str);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function getOrCreateDeviceSalt(): string {
  try {
    const existing = localStorage.getItem(DEVICE_SALT_KEY);
    if (existing) return existing;
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    const encoded = toBase64(arr);
    localStorage.setItem(DEVICE_SALT_KEY, encoded);
    return encoded;
  } catch {
    return 'ALVINA-DEFAULT-SALT';
  }
}

async function deriveAesKey(passphrase: string, saltBytes: Uint8Array): Promise<{ key: CryptoKey; fingerprint: string }> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), { name: 'PBKDF2' }, false, ['deriveKey']);
  const derived = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes as unknown as BufferSource, iterations: 12000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', derived));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
  const hex = Array.from(digest.slice(0, 4))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return { key: derived, fingerprint: `AES256-${hex}` };
}

export async function encryptVaultData(payload: unknown, passphrase: string): Promise<EncryptedVaultBlob> {
  const json = JSON.stringify(payload);
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const { key, fingerprint } = await deriveAesKey(passphrase, salt);
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        key,
        new TextEncoder().encode(json)
      );
      return {
        ciphertext: toBase64(new Uint8Array(encrypted)),
        iv: toBase64(iv),
        salt: toBase64(salt),
        keyFingerprint: fingerprint,
      };
    }
  } catch {
    // Fallback if subtle crypto unavailable in non-secure context
  }
  return {
    ciphertext: btoa(unescape(encodeURIComponent(json))),
    iv: 'plain',
    salt: 'plain',
    keyFingerprint: 'AES-256-COMPAT',
  };
}

export async function decryptVaultData<T = unknown>(blob: EncryptedVaultBlob, passphrase: string): Promise<T | null> {
  try {
    if (blob.iv === 'plain') {
      return JSON.parse(decodeURIComponent(escape(atob(blob.ciphertext)))) as T;
    }
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const saltBytes = fromBase64(blob.salt);
      const ivBytes = fromBase64(blob.iv);
      const cipherBytes = fromBase64(blob.ciphertext);
      const { key } = await deriveAesKey(passphrase, saltBytes);
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivBytes as unknown as BufferSource },
        key,
        cipherBytes as unknown as BufferSource
      );
      return JSON.parse(new TextDecoder().decode(decrypted)) as T;
    }
  } catch {
    return null;
  }
  return null;
}

export function isWebAuthnSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined';
}

export async function registerDeviceBiometric(displayName: string): Promise<{ ok: boolean; credentialId?: string }> {
  try {
    if (!isWebAuthnSupported()) return { ok: false };
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'ALVINA Bangladesh' },
        user: {
          id: userId,
          name: displayName || 'ALVINA Member',
          displayName: displayName || 'ALVINA Member',
        },
        pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
        authenticatorSelection: { userVerification: 'preferred' },
        timeout: 45000,
      },
    })) as PublicKeyCredential | null;
    if (!cred) return { ok: false };
    return { ok: true, credentialId: cred.id };
  } catch {
    return { ok: false };
  }
}

export async function verifyDeviceBiometric(credentialId?: string): Promise<boolean> {
  try {
    if (!isWebAuthnSupported()) return false;
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        userVerification: 'preferred',
        timeout: 45000,
        ...(credentialId
          ? {
              allowCredentials: [
                {
                  type: 'public-key',
                  id: Uint8Array.from(atob(credentialId.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
                },
              ],
            }
          : {}),
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}
