"use client";
import { useState } from "react";
import { showToast } from "./toast";

/**
 * The original email contact card. The address arrives base64-encoded and is only decoded
 * when someone clicks, so it never sits in the page as plain text for scrapers.
 */
export function EmailCard({ encoded }: { encoded: string }) {
    const [email, setEmail] = useState<string | null>(null);

    const reveal = () => setEmail((current) => current ?? atob(encoded));

    const copy = async () => {
        const address = email ?? atob(encoded);
        try {
            await navigator.clipboard.writeText(address);
            showToast("Email copied! 📋");
        } catch {
            showToast("Couldn't copy. Select the address instead.");
        }
    };

    return (
        <div className="contact-card email">
            <div className="icon-box">
                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor" aria-hidden="true">
                    <path d="M0 0h24v24H0V0z" fill="none" />
                    <path d="M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6zm-2 0l-8 5-8-5h16zm0 12H4V8l8 5 8-5v10z" />
                </svg>
            </div>
            <div className="info">
                <h3>Email</h3>
                {email ? (
                    <>
                        <p className="email-address">{email}</p>
                        <div className="email-actions">
                            <button type="button" onClick={copy}>Copy</button>
                            <a href={`mailto:${email}`}>Write Email</a>
                        </div>
                    </>
                ) : (
                    <button type="button" className="email-reveal" onClick={reveal}>Show Address</button>
                )}
            </div>
        </div>
    );
}
