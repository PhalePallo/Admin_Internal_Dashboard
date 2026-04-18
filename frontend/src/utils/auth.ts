import {
  clearDesktopAuthSession,
  getDesktopAuthSession,
  isTauriDesktop,
  setDesktopAuthSession,
  type StoredAuthSession,
} from "./desktopSession";

const AUTH_TOKEN_KEY = "authToken";
const USER_KEY = "user";
const AUTH_CHANGE_EVENT = "auth-change";

export interface AuthenticatedUser {
  id?: string;
  email: string;
  role: "admin" | "sales" | "ops";
  created_at?: string;
  updated_at?: string;
}

let authSessionCache: StoredAuthSession | null = null;

function emitAuthChange() {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

function normalizeUser(user: AuthenticatedUser): AuthenticatedUser {
  return {
    ...user,
    role: user.role || "sales",
  };
}

function applyAuthSession(session: StoredAuthSession | null) {
  authSessionCache = session
    ? {
        token: session.token,
        user: normalizeUser(session.user),
      }
    : null;
}

function readBrowserAuthSession(): StoredAuthSession | null {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);

  if (!token || !rawUser) {
    return null;
  }

  try {
    return {
      token,
      user: normalizeUser(JSON.parse(rawUser) as AuthenticatedUser),
    };
  } catch {
    clearBrowserAuthSession();
    return null;
  }
}

function persistBrowserAuthSession(session: StoredAuthSession) {
  localStorage.setItem(AUTH_TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

function clearBrowserAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function hydrateAuthSession() {
  const browserSession = readBrowserAuthSession();

  if (isTauriDesktop()) {
    try {
      const desktopSession = await getDesktopAuthSession();

      if (desktopSession) {
        clearBrowserAuthSession();
        applyAuthSession(desktopSession);
        return desktopSession;
      }

      if (browserSession) {
        await setDesktopAuthSession(browserSession);
        clearBrowserAuthSession();
        applyAuthSession(browserSession);
        return browserSession;
      }
    } catch (error) {
      console.warn("Unable to hydrate desktop auth session:", error);
    }
  }

  applyAuthSession(browserSession);
  return browserSession;
}

export function getStoredToken(): string | null {
  if (authSessionCache?.token) {
    return authSessionCache.token;
  }

  const browserSession = readBrowserAuthSession();
  applyAuthSession(browserSession);

  return authSessionCache?.token ?? null;
}

export function getStoredUser(): AuthenticatedUser | null {
  if (authSessionCache?.user) {
    return authSessionCache.user;
  }

  const browserSession = readBrowserAuthSession();
  applyAuthSession(browserSession);

  return authSessionCache?.user ?? null;
}

export function isAuthenticated(): boolean {
  return Boolean(getStoredToken());
}

export async function setAuthSession(token: string, user: AuthenticatedUser) {
  const session: StoredAuthSession = {
    token,
    user: normalizeUser(user),
  };

  applyAuthSession(session);

  if (isTauriDesktop()) {
    clearBrowserAuthSession();
    await setDesktopAuthSession(session);
  } else {
    persistBrowserAuthSession(session);
  }

  emitAuthChange();
}

export async function clearAuthSession() {
  applyAuthSession(null);

  if (isTauriDesktop()) {
    clearBrowserAuthSession();
    try {
      await clearDesktopAuthSession();
    } catch (error) {
      console.warn("Unable to clear desktop auth session:", error);
    }
  } else {
    clearBrowserAuthSession();
  }

  emitAuthChange();
}

export function subscribeToAuthChanges(callback: () => void) {
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
