import { NextResponse, type NextRequest } from "next/server";
import { portfolioProjects, projectDestination } from "@/lib/portfolio";

// Earnslate was renamed; keep its old links working.
const RENAMED: Record<string, string> = { earnslate: "eonslate" };

/** Old project detail links (project.html?id=...) now go to the project's own destination. */
export function GET(request: NextRequest) {
    const id = request.nextUrl.searchParams.get("id") ?? "";
    const project = portfolioProjects.find((p) => p.id === (RENAMED[id] ?? id));
    const target = project ? projectDestination(project) : new URL("/#work", request.url).toString();
    return NextResponse.redirect(target, 308);
}
