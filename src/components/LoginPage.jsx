import React, { useState, useEffect } from 'react';
import { verifyCredentials, getLockoutState, recordFailedAttempt } from '../utils/auth';

const formatRemaining = (ms) => {
  const totalSec = Math.ceil(ms / 1000);
  if (totalSec >= 60) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${totalSec}s`;
};

const LoginPage = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lockout, setLockout] = useState(() => getLockoutState());

  useEffect(() => {
    if (!lockout.locked) return;
    const timer = setInterval(() => {
      const next = getLockoutState();
      setLockout(next);
      if (!next.locked) {
        setError('');
        clearInterval(timer);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [lockout.locked]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const currentLock = getLockoutState();
    if (currentLock.locked) {
      setLockout(currentLock);
      setError(`Too many failed attempts. Try again in ${formatRemaining(currentLock.remainingMs)}.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const ok = await verifyCredentials(username, password);
      if (ok) {
        onLoginSuccess();
        return;
      }
      const next = recordFailedAttempt();
      setLockout(next);
      if (next.locked) {
        setError(`Too many failed attempts. Locked for ${formatRemaining(next.remainingMs)}.`);
      } else if (next.attempts >= 3) {
        setError(`Invalid credentials. ${next.remainingAttempts} attempt${next.remainingAttempts === 1 ? '' : 's'} left before lockout.`);
      } else {
        setError('Invalid username or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100vw',
      background: 'var(--bg)',
      fontFamily: "'Poppins', sans-serif",
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        background: 'var(--surface)',
        border: '4px solid var(--border)',
        boxShadow: '8px 8px 0px var(--border)',
        padding: '40px',
        width: '100%',
        maxWidth: '400px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <h1 style={{ 
          margin: '0', 
          fontSize: '2rem', 
          textTransform: 'uppercase', 
          fontFamily: "'Pathway Gothic One', sans-serif",
          letterSpacing: '1px',
          textAlign: 'center'
        }}>
          🔒 Admin Login
        </h1>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {lockout.locked ? (
            <div style={{
              background: 'var(--danger)',
              color: 'white',
              padding: '10px',
              border: '2px solid var(--border)',
              fontWeight: 'bold',
              textAlign: 'center'
            }}>
              Login locked. Try again in {formatRemaining(lockout.remainingMs)}.
            </div>
          ) : error ? (
            <div style={{
              background: 'var(--danger)',
              color: 'white',
              padding: '10px',
              border: '2px solid var(--border)',
              fontWeight: 'bold',
              textAlign: 'center'
            }}>
              {error}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 'bold' }}>Username / Phone</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="username"
              disabled={lockout.locked || submitting}
              style={{
                padding: '12px',
                border: '2px solid var(--border)',
                background: 'var(--bg)',
                fontFamily: 'inherit',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 'bold' }}>Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              disabled={lockout.locked || submitting}
              style={{
                padding: '12px',
                border: '2px solid var(--border)',
                background: 'var(--bg)',
                fontFamily: 'inherit',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>

          <button 
            type="submit"
            className="btn btn-primary"
            disabled={lockout.locked || submitting}
            style={{
              padding: '15px',
              fontSize: '1.2rem',
              marginTop: '10px',
              opacity: lockout.locked || submitting ? 0.6 : 1,
              cursor: lockout.locked || submitting ? 'not-allowed' : 'pointer'
            }}
          >
            {lockout.locked ? `LOCKED (${formatRemaining(lockout.remainingMs)})` : submitting ? 'VERIFYING...' : 'LOGIN'}
          </button>
        </form>

      </div>
    </div>
  );
};

export default LoginPage;
