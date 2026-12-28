import { create } from "zustand";

type Theme = "light" | "dark" | "system";

function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export const useTheme = create<{ theme: Theme; setTheme: (theme: Theme) => void }>((set) => ({
  theme: (localStorage.getItem("rf-theme") as Theme) || "system",
  setTheme: (theme) => {
    localStorage.setItem("rf-theme", theme);
    applyTheme(theme);
    set({ theme });
  },
}));

applyTheme((localStorage.getItem("rf-theme") as Theme) || "system");
