import type { Metadata } from "next";
import { getTerminalData } from "@/lib/terminal-data";
import { TerminalClient } from "./TerminalClient";
import "./terminal.css";

export const metadata: Metadata = { title: "Terminal | Tremors", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function TerminalPage() { return <main className="min-h-screen"><TerminalClient data={await getTerminalData()} /></main>; }
