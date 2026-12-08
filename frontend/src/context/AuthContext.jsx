import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('medislot_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('medislot_token') || null);
  const [role, setRole] = useState(() => localStorage.getItem('medislot_role') || null);

  const login = (userData, authToken) => {
    const userRole = userData?.role || 'patient';
    setUser(userData);
    setToken(authToken);
    setRole(userRole);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    localStorage.setItem('medislot_token', authToken);
    localStorage.setItem('medislot_role', userRole);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('medislot_user');
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_role');
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
