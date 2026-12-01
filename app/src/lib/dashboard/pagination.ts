export function nextPage(link: string | null): string | null {
    const segment = (link ?? "").split(",").find((part) => part.includes('rel="next"'));
    return segment?.match(/<([^>]+)>/)?.[1] ?? null;
}
