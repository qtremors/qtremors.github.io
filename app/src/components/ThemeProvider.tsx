"use client";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

type Theme = "dark" | "light";
type ThemeControls = { theme: Theme; setTheme: (theme: Theme) => void; toggleTheme: () => void };
const ThemeContext = createContext<ThemeControls | undefined>(undefined);
const currentTheme = (): Theme => document.documentElement.dataset.theme === "light" ? "light" : "dark";
const serverTheme = (): Theme => "dark";
function subscribe(notify: () => void) {
    window.addEventListener("tremors-theme", notify);
    return () => window.removeEventListener("tremors-theme", notify);
}
function setTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    // Same key the portfolio pages use, so the choice carries across the whole site.
    try { localStorage.setItem("theme_pref", theme); } catch { /* Theme still works with storage disabled. */ }
    window.dispatchEvent(new Event("tremors-theme"));
}
export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useSyncExternalStore(subscribe, currentTheme, serverTheme);
    return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme: () => setTheme(currentTheme() === "dark" ? "light" : "dark") }}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
    const controls = useContext(ThemeContext);
    if (!controls) throw new Error("ThemeProvider is missing.");
    return controls;
}
