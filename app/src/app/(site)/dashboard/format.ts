/* One date style for the whole dashboard: "30 Nov", with the year only when it is not this
   year. Timestamps show in the viewer's time zone; saved days (YYYY-MM-DD) are calendar
   days, so they are read as UTC to stay on the right date. */

const thisYear = () => new Date().getFullYear();

/** A timestamp's day, in the viewer's time zone. */
export function day(iso: string): string {
    const date = new Date(iso);
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: date.getFullYear() === thisYear() ? undefined : "numeric" });
}

/** A timestamp's day and time, in the viewer's time zone. */
export function dayTime(iso: string): string {
    return `${day(iso)}, ${new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}

/** A saved calendar day (YYYY-MM-DD). */
export function calendarDay(date: string): string {
    const parsed = new Date(date.slice(0, 10) + "T00:00:00Z");
    return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: parsed.getUTCFullYear() === thisYear() ? undefined : "numeric" });
}

/** "3 hours ago", "yesterday", or a date. */
export function ago(iso: string): string {
    const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (minutes < 2) return "just now";
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    return days === 1 ? "yesterday" : day(iso);
}
