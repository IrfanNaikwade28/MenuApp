import { createContext, useContext, useEffect, useState } from "react";
import {
  getCurrentSession,
  getStoredOwner,
  getStoredToken,
  logOut as clearAuth,
  ownerLogin,
} from "../api/auth";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [owner, setOwner] = useState(getStoredOwner);
  const [token, setToken] = useState(getStoredToken);

  useEffect(() => {
    if (!token) return;
    getCurrentSession().then((session) => {
      if (session) {
        setOwner(session.owner);
        setToken(session.token);
      } else {
        setOwner(null);
        setToken(null);
      }
    });
  }, []);

  const login = async (email, password) => {
    const data = await ownerLogin(email, password);
    setToken(data.token);
    setOwner(data.owner);
    return data;
  };

  const logout = () => {
    clearAuth();
    setToken(null);
    setOwner(null);
  };

  return (
    <AuthContext.Provider
      value={{
        owner,
        token,
        isOwner: Boolean(owner && token),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
