import { NextResponse } from "next/server";
import { verifyAdminCookie } from "@/lib/auth";

export async function GET() { return NextResponse.json({ isAdmin: await verifyAdminCookie() }, { headers: { "Cache-Control": "no-store" } }); }
