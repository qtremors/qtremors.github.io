"use client";
import Link from "next/link";
import { useAdmin } from "@/components/AdminContext";

/** Header icon for the Dashboard, shown only to the signed-in owner. The page itself stays public. */
export function OwnerDashboardLink() {
    const { isAdmin } = useAdmin();
    if (!isAdmin) return null;
    return (
        <Link href="/dashboard" className="icon-button" title="Dashboard" aria-label="Open the dashboard">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
            </svg>
        </Link>
    );
}
