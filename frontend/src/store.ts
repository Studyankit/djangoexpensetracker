import { create } from "zustand";

type AuthState = {
  isAuthenticated: boolean;
  setAuthenticated: (value: boolean) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: Boolean(localStorage.getItem("finsight_access")),
  setAuthenticated: (value) => set({ isAuthenticated: value }),
  logout: () => {
    localStorage.removeItem("finsight_access");
    localStorage.removeItem("finsight_refresh");
    set({ isAuthenticated: false });
  },
}));
