const AUTH_KEY = 'student_manager_auth_timestamp';
const AUTH_SIG_KEY = 'student_manager_auth_sig';
const LOCKOUT_KEY = 'student_manager_auth_lockout';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS_BEFORE_LOCK = 5;
const SALT = 'paisa-lainden-v1:';

// Salted SHA-256 digests so plaintext credentials are never exposed in JSX source
const ALLOWED_USER_HASHES = [
  '1f94ba58fcfde3fa855ecddc04b9553e09462e5818347d90823d9066b61127b6',
  '81b24f25779e9565cea22a3fb86ac1bcddce0794374efc8d653f460e62cf01ea'
];
const PASSWORD_HASH = 'b3bb8c10178a180f38cfd53bcbed044bc08ea66b38ed4a686d691b8a3de9f03f';

const sha256Hex = async (input) => {
  const data = new TextEncoder().encode(SALT + input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

export const verifyCredentials = async (username, password) => {
  if (!username || !password) return false;
  if (!crypto?.subtle?.digest) return false;
  const [userHash, passHash] = await Promise.all([
    sha256Hex(username.trim()),
    sha256Hex(password)
  ]);
  return ALLOWED_USER_HASHES.includes(userHash) && passHash === PASSWORD_HASH;
};

export const getLockoutState = () => {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { locked: false, remainingMs: 0, attempts: 0 };
    const parsed = JSON.parse(raw);
    const now = Date.now();
    const lockUntil = Number(parsed.lockUntil || 0);
    const attempts = Number(parsed.attempts || 0);
    if (lockUntil > now) {
      return { locked: true, remainingMs: lockUntil - now, attempts };
    }
    return { locked: false, remainingMs: 0, attempts };
  } catch {
    return { locked: false, remainingMs: 0, attempts: 0 };
  }
};

export const recordFailedAttempt = () => {
  const current = getLockoutState();
  const attempts = current.attempts + 1;
  let lockoutMs = 0;

  if (attempts >= 10) {
    lockoutMs = 30 * 60 * 1000; // 30 min
  } else if (attempts >= 8) {
    lockoutMs = 10 * 60 * 1000; // 10 min
  } else if (attempts >= 6) {
    lockoutMs = 2 * 60 * 1000; // 2 min
  } else if (attempts >= MAX_ATTEMPTS_BEFORE_LOCK) {
    lockoutMs = 30 * 1000; // 30 sec
  }

  const lockUntil = lockoutMs > 0 ? Date.now() + lockoutMs : 0;
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify({ attempts, lockUntil }));
  } catch {
    // ignore storage errors
  }

  return {
    locked: lockUntil > 0,
    remainingMs: lockoutMs,
    attempts,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS_BEFORE_LOCK - attempts)
  };
};

export const clearLoginAttempts = () => {
  try {
    localStorage.removeItem(LOCKOUT_KEY);
  } catch {
    // ignore storage errors
  }
};

const makeSessionSig = (ts) => {
  let h = 2166136261;
  const s = `${SALT}session:${ts}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
};

export const login = () => {
  clearLoginAttempts();
  const ts = Date.now().toString();
  localStorage.setItem(AUTH_KEY, ts);
  localStorage.setItem(AUTH_SIG_KEY, makeSessionSig(ts));
};

export const logout = () => {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(AUTH_SIG_KEY);
};

export const isAuthenticated = () => {
  const timestamp = localStorage.getItem(AUTH_KEY);
  const sig = localStorage.getItem(AUTH_SIG_KEY);
  if (!timestamp || !sig) return false;
  if (sig !== makeSessionSig(timestamp)) {
    logout();
    return false;
  }

  const age = Date.now() - parseInt(timestamp, 10);
  if (isNaN(age) || age < 0 || age > SEVEN_DAYS_MS) {
    logout();
    return false;
  }

  return true;
};
