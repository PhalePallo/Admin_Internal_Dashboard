import "./App.css";
import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import Splash from "./pages/Splash";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AcceptInvite from "./pages/AcceptInvite";
import {
  hydrateAuthSession,
  isAuthenticated,
  subscribeToAuthChanges,
} from "./utils/auth";

function ProtectedRoute({ isAuthed }: { isAuthed: boolean }) {
  return isAuthed ? <Outlet /> : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({ isAuthed }: { isAuthed: boolean }) {
  return isAuthed ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const timer = setTimeout(() => {
      if (isMounted) {
        setShowSplash(false);
      }
    }, 3000);

    void hydrateAuthSession()
      .catch((error) => {
        console.error("Failed to hydrate auth session:", error);
      })
      .finally(() => {
        if (isMounted) {
          setIsAuthed(isAuthenticated());
          setAuthReady(true);
        }
      });

    const unsubscribe = subscribeToAuthChanges(() => {
      setIsAuthed(isAuthenticated());
    });

    return () => {
      isMounted = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  if (showSplash || !authReady) {
    return <Splash />;
  }

  return (
    <Router>
      <Routes>
        <Route element={<PublicOnlyRoute isAuthed={isAuthed} />}>
          <Route path="/login" element={<Login />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/accept-invite" element={<AcceptInvite />} />
        <Route element={<ProtectedRoute isAuthed={isAuthed} />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
        <Route
          path="/"
          element={
            isAuthed ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
