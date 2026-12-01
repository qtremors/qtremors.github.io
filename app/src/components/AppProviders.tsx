"use client";
import type { ReactNode } from "react";
import { ThemeProvider } from "./ThemeProvider";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { AdminProvider } from "./AdminContext";

export function AppProviders({ children }: { children: ReactNode }) {
    return <ThemeProvider><AdminProvider><KeyboardShortcuts />{children}</AdminProvider></ThemeProvider>;
}
