import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

function getInitialAuthState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        user: parsed.user || null,
        token: parsed.token || null,
        role: parsed.role || null,
      };
    }
  } catch {
    // Ignore malformed storage data
  }
  return { user: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getInitialAuthState);

  const login = ({ user, token, role }) => {
    const nextAuth = { user, token, role };
    setAuth(nextAuth);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    } catch {
      // Ignore storage errors
    }
  };

  const logout = () => {
    const emptyAuth = { user: null, token: null, role: null };
    setAuth(emptyAuth);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
