import { describe, expect, it, vi } from "vitest";
import { contributionWeeks, loadPublicContributions, parseContributionCalendar } from "@/lib/dashboard/contributions";

const fixture = `<h2 id="js-contribution-activity-description">5 contributions in the last year</h2>
<td id="thu" data-date="2026-10-22" data-level="2"></td>
<td id="wed" data-date="2026-10-21" data-level="0"></td>
<tool-tip for="wed">No contributions on October 21st.</tool-tip>
<tool-tip for="thu">5 contributions on October 22nd.</tool-tip>`;

describe("public GitHub contribution calendar", () => {
    it("uses GitHub's exact daily counts and intensity levels, sorted by date", () => {
        expect(parseContributionCalendar(fixture)).toMatchObject({ total: 5, days: [
            { date: "2026-10-21", count: 0, level: 0 }, { date: "2026-10-22", count: 5, level: 2 },
        ] });
    });
    it("rejects missing daily counts instead of treating them as zero", () => {
        expect(() => parseContributionCalendar(fixture.replace(/<tool-tip for="wed">.*?<\/tool-tip>/, ""))).toThrow("Incomplete");
    });
    it("rejects gaps in the reported dates", () => {
        expect(() => parseContributionCalendar(fixture.replace("2026-10-21", "2026-10-19"))).toThrow("Incomplete");
    });
    it("aligns weeks to Sunday and only pads outside the reported range", () => {
        const weeks = contributionWeeks(parseContributionCalendar(fixture));
        expect(weeks).toHaveLength(1);
        expect(weeks[0]).toHaveLength(7);
        expect(weeks[0][0]).toEqual({ date: "2026-10-18", count: null, level: 0 });
        expect(weeks[0][3]).toEqual({ date: "2026-10-21", count: 0, level: 0 });
        expect(weeks[0][4]).toEqual({ date: "2026-10-22", count: 5, level: 2 });
    });
    it("requests the public profile without forwarding an API token or cookies", async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(fixture));
        vi.stubGlobal("fetch", fetchMock);
        try {
            await expect(loadPublicContributions("qtremors", new AbortController().signal)).rejects.toThrow("year is incomplete");
            expect(fetchMock.mock.calls[0][0]).toBe("https://github.com/users/qtremors/contributions");
            expect(fetchMock.mock.calls[0][1].headers).toEqual({ Accept: "text/html", "Accept-Language": "en" });
        } finally { vi.unstubAllGlobals(); }
    });
});
