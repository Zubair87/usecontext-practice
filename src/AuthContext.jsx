import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

const STORAGE_KEY = "loggedInEmail";

export function AuthProvider({ children }) {
  // Lazy initial state: page khulte hi localStorage se purana login utha leta hai
  const [user, setUser] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const login = (email) => {
    setUser(email);
    try {
      localStorage.setItem(STORAGE_KEY, email);
    } catch {
      // storage band ho to bhi app chalti rahe
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth ko AuthProvider ke andar use karein");
  return context;
}