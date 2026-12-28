import { create } from "zustand";
import { api, ensureCsrf, setCsrfToken } from "../services/api";
import type { UserProfile } from "../types/resume";

type AuthState = {
  user: UserProfile | null;
  loading: boolean;
  setUser: (user: UserProfile | null) => void;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user }),
  hydrate: async () => {
    try {
      await ensureCsrf();
      const { data } = await api.get("/auth/me");
      setCsrfToken(data.csrf_token);
      set({ user: data.user, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },
  logout: async () => {
    await api.post("/auth/logout");
    set({ user: null });
  },
}));
