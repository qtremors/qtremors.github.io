/**
 * Site Configuration
 * Centralized configuration for easy customization
 */

import { personal } from "@/content/personal";
import type { ContactLink, TechStackCategory } from "@/types";

// Personal Info
export const PERSONAL = {
    name: personal.name,
    handle: "Tremors",
    tagline: "Software Engineer",
    bio: "Software Engineer focused on building clean, useful, and maintainable software.",
    location: "In-House (Self-Directed)",
    availableForWork: true,
} as const;

// Contact Links
export const CONTACT_LINKS: ContactLink[] = [
    {
        id: "email",
        label: "Email",
        url: `mailto:${personal.email}`,
    },
    {
        id: "github",
        label: "GitHub",
        url: personal.github,
    },
    {
        id: "website",
        label: "Website",
        url: personal.work,
    },
];

// Tech stack organized by category: shown on the home page and by the terminal's /techstack.
export const TECH_STACK: TechStackCategory[] = [
    {
        id: "languages",
        label: "Languages",
        skills: ["HTML5", "CSS3", "Python", "TypeScript", "SQL", "Kotlin", "Rust"],
    },
    {
        id: "frameworks",
        label: "Frameworks & Libraries",
        skills: ["FastAPI", "Django", "React", "Next.js", "Jetpack Compose"],
    },
    {
        id: "databases",
        label: "Databases & ORM",
        skills: ["Django ORM", "SQLAlchemy", "Prisma", "SQLite", "PostgreSQL"],
    },
    {
        id: "ai-data",
        label: "AI & Data Science",
        skills: ["NumPy", "Pandas", "Matplotlib", "Gemini API", "TensorFlow"],
    },
    {
        id: "tools",
        label: "Tools & Environment",
        skills: ["Git", "Jupyter", "Zed", "Codex", "Linux"],
    },
];

// Brand color for each skill, used as its accent on the home page.
export const SKILL_COLORS: Record<string, string> = {
    HTML5: "#E34F26", CSS3: "#1572B6", Python: "#3776AB", TypeScript: "#3178C6", SQL: "#336791",
    Kotlin: "#7F52FF", Rust: "#CE422B", FastAPI: "#009688", Django: "#44B78B", React: "#61DAFB",
    "Next.js": "#FFFFFF", "Jetpack Compose": "#4285F4", "Django ORM": "#44B78B", SQLAlchemy: "#D71F00",
    Prisma: "#5A67D8", SQLite: "#0F80CC", PostgreSQL: "#336791", NumPy: "#4DABCF", Pandas: "#8A6FD1",
    Matplotlib: "#11557C", "Gemini API": "#8E75B2", TensorFlow: "#FF6F00", Git: "#F05032",
    Jupyter: "#F37626", Zed: "#084CCF", Codex: "#10A37F", Linux: "#FCC624",
};
