"use client";

import type { ModeProps } from "@/types";
import { TerminalPage } from "./TerminalPage";

export function TerminalClient({ data }: ModeProps) { return <TerminalPage data={data} />; }
