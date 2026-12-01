/**
 * StatusBar Component
 * Bottom status bar showing terminal info with mobile back button
 */

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ThemeColors, ThemeId, FontId } from "../lib/types";
import pkg from "../../../../../package.json";

interface Props {
    theme: ThemeColors;
    themeId: ThemeId;
    font: FontId;
    isAdmin: boolean;
}

export function StatusBar({ theme, themeId, font, isAdmin }: Props) {
    return (
        <div
            className="flex items-center justify-between px-4 py-1 text-xs"
            style={{ backgroundColor: theme.panel, borderTopWidth: 1, borderColor: theme.border }}
        >
            <nav aria-label="Main navigation" className="flex items-center gap-3" style={{ color: theme.muted }}>
            <Link
                href="/"
                className="flex items-center gap-1 hover:opacity-80 transition-opacity"
                style={{ color: theme.muted }}
            >
                <ArrowLeft className="w-3 h-3" />
                <span>Home</span>
            </Link>
            <Link href="/dashboard" prefetch={false} className="hover:opacity-80 transition-opacity">Dashboard</Link>
            <Link href="/terminal" prefetch={false} aria-current="page" style={{ color: theme.text }}>Terminal</Link>
            </nav>

            <div className="hidden sm:flex gap-4" style={{ color: theme.muted }}>
                <span>{themeId === "rosepine" ? "oled" : themeId}</span>
                <span>{font}</span>
            </div>
            <div style={{ color: theme.muted }}>
                {isAdmin && <span style={{ color: theme.success }}>● admin </span>}
                <span className="hidden sm:inline">tremors-term </span>v{pkg.version}
            </div>
        </div>
    );
}
