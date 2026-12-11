import { create } from "zustand";

type AuthSession = {
  token: string | null;
  refreshToken: string | null;
  username: string | null;
};

type AuthState = AuthSession & {
  setSession: (payload: {
    token: string;
    refreshToken?: string | null;
    username: string;
  }) => void;
  clearSession: () => void;
};

const STORAGE_KEY = "wms_auth_session";

const loadInitialSession = (): AuthSession => {
  if (typeof window === "undefined") {
    return { token: null, refreshToken: null, username: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, refreshToken: null, username: null };
    const parsed = JSON.parse(raw);
    return {
      token: typeof parsed.token === "string" ? parsed.token : null,
      refreshToken:
        typeof parsed.refreshToken === "string" ? parsed.refreshToken : null,
      username: typeof parsed.username === "string" ? parsed.username : null,
    };
  } catch {
    return { token: null, refreshToken: null, username: null };
  }
};

const initial = loadInitialSession();

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initial.token,
  refreshToken: initial.refreshToken,
  username: initial.username,
  setSession: ({ token, refreshToken, username }) => {
    const nextRefreshToken =
      refreshToken !== undefined ? refreshToken : get().refreshToken;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          token,
          refreshToken: nextRefreshToken,
          username,
        }),
      );
    }
    set({ token, refreshToken: nextRefreshToken, username });
  },
  clearSession: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({ token: null, refreshToken: null, username: null });
  },
}));
