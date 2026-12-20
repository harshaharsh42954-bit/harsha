import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface VerifiedSessionUser {
  uid: string;
  isGuest: boolean;
  email?: string;
  name?: string;
  provider: 'firebase' | 'guest';
}

interface FirebaseConfigFile {
  projectId: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let cachedProjectId = '';
if (fs.existsSync(configPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseConfigFile;
    cachedProjectId = raw.projectId || '';
  } catch {
    cachedProjectId = '';
  }
}

const GUEST_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache = { certs: {}, expiresAt: 0 };

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }

  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase public verification keys.');
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  certCache = {
    certs,
    expiresAt: now + maxAgeMs,
  };
  return certs;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedSessionUser | null> {
  if (!cachedProjectId || !token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const signatureValid = verifier.verify(cert, decodeBase64Url(parts[2]));
    if (!signatureValid) return null;

    const payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf-8')) as {
      iss?: string;
      aud?: string;
      exp?: number;
      iat?: number;
      sub?: string;
      email?: string;
      name?: string;
      firebase?: { sign_in_provider?: string };
    };

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${cachedProjectId}`;
    if (
      payload.iss !== expectedIss ||
      payload.aud !== cachedProjectId ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec
    ) {
      return null;
    }

    const isGuest = payload.firebase?.sign_in_provider === 'anonymous';
    return {
      uid: payload.sub,
      isGuest,
      email: payload.email,
      name: payload.name,
      provider: 'firebase',
    };
  } catch {
    return null;
  }
}

export function createSignedGuestToken(uid?: string): { token: string; uid: string } {
  const safeUid =
    uid && /^guest_[a-zA-Z0-9_-]{8,64}$/.test(uid)
      ? uid
      : `guest_${crypto.randomUUID().replace(/-/g, '')}`;

  const payloadObj = {
    uid: safeUid,
    isGuest: true,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };

  const encoded = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', GUEST_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    uid: safeUid,
  };
}

export function verifySignedGuestToken(token: string): VerifiedSessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', GUEST_SECRET).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      uid?: string;
      isGuest?: boolean;
      exp?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.uid || typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      return null;
    }
    return {
      uid: payload.uid,
      isGuest: true,
      name: 'Guest User',
      provider: 'guest',
    };
  } catch {
    return null;
  }
}
