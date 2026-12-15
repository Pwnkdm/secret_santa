import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret-files-2026-xmas-mystery-key';

export function hashPasscode(passcode) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(passcode), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(passcode), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signToken(payload, expiresIn = '24h') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

export function generateRandomSecret() {
  return crypto.randomBytes(16).toString('hex');
}

export function extractBearerToken(request) {
  const auth = request.headers.get('authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

export function verifyHostRequest(request, roomCode = null) {
  const token = extractBearerToken(request);
  if (!token) return { error: 'Host authorization required', status: 401 };
  try {
    const decoded = verifyToken(token);
    if (decoded.role !== 'host') {
      return { error: 'Insufficient permissions: host role required', status: 403 };
    }
    if (roomCode && decoded.roomCode !== roomCode.toUpperCase()) {
      return { error: 'Host token does not match this room', status: 403 };
    }
    return { auth: decoded };
  } catch {
    return { error: 'Invalid or expired host session', status: 401 };
  }
}

export function verifyPlayerRequest(request, roomCode = null) {
  const token = extractBearerToken(request);
  if (!token) return { error: 'Player authorization required', status: 401 };
  try {
    const decoded = verifyToken(token);
    if (decoded.role !== 'player') {
      return { error: 'Invalid player token', status: 403 };
    }
    if (roomCode && decoded.roomCode !== roomCode.toUpperCase()) {
      return { error: 'Player token does not match this room', status: 403 };
    }
    return { auth: decoded };
  } catch {
    return { error: 'Invalid or expired player session', status: 401 };
  }
}
