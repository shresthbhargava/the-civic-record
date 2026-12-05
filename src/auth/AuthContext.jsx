import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { AuthContext } from './useAuth';

const TOKEN_KEY = 'civicos.token';

// Storage can throw when the browser blocks it; the session then lasts until reload.
function readToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // nothing to do
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);

  // After a reload only the token is known, so ask who it belongs to
  useEffect(() => {
    if (!token || user) return undefined;
    let current = true;
    apiFetch('/api/v1/auth/me', { token })
      .then((me) => {
        if (current) setUser(me);
      })
      .catch((err) => {
        // Only a 401 means the token is dead; keep it through network or server trouble
        if (current && err.status === 401) {
          storeToken(null);
          setToken(null);
        }
      });
    return () => {
      current = false;
    };
  }, [token, user]);

  const register = (email, password) =>
    apiFetch('/api/v1/auth/register', { method: 'POST', body: { email, password } });

  const login = async (email, password) => {
    const session = await apiFetch('/api/v1/auth/login', { method: 'POST', body: { email, password } });
    storeToken(session.token);
    setToken(session.token);
    setUser(session.user);
  };

  const logout = async () => {
    const revoking = token;
    storeToken(null);
    setToken(null);
    setUser(null);
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST', token: revoking });
    } catch (err) {
      // Already signed out here; an unrevoked token expires on its own
      console.warn('Sign out did not reach the server:', err.message);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
