import colors from "./language-colors.json";

// Language colors from GitHub Linguist's languages.yml, retrieved 2026-10-22.
// https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml
export function languageColor(language: string): string {
    return (colors as Record<string, string>)[language] ?? "#8b949e";
}
