export interface StoredAuthUser {
  id?: string;
  email: string;
  role: "admin" | "sales" | "ops";
  created_at?: string;
  updated_at?: string;
}

export interface StoredAuthSession {
  token: string;
  user: StoredAuthUser;
}

type TauriInvoke = <T>(
  command: string,
  args?: Record<string, unknown>
) => Promise<T>;

function getTauriInvoke(): TauriInvoke | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.__TAURI__?.core?.invoke ?? null;
}

export function isTauriDesktop(): boolean {
  return Boolean(getTauriInvoke());
}

export async function getDesktopAuthSession() {
  const invoke = getTauriInvoke();

  if (!invoke) {
    return null;
  }

  return invoke<StoredAuthSession | null>("get_auth_session");
}

export async function setDesktopAuthSession(session: StoredAuthSession) {
  const invoke = getTauriInvoke();

  if (!invoke) {
    return;
  }

  await invoke("set_auth_session", { session });
}

export async function clearDesktopAuthSession() {
  const invoke = getTauriInvoke();

  if (!invoke) {
    return;
  }

  await invoke("clear_auth_session");
}
