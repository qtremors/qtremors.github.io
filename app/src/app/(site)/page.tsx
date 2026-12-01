import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero, About, Skills, Contact } from "@/components/site/OriginalMarkup";
import { ProjectGroups } from "@/components/site/ProjectGroups";
import { ProjectSkeletons } from "@/components/site/ProjectSkeletons";
import { getHomeProjects } from "@/lib/home-data";
import { PROJECT_CATEGORIES } from "@/lib/portfolio";
import { personal } from "@/content/personal";

// Rebuilt at most hourly; project numbers come from the dashboard's saved GitHub snapshot.
export const revalidate = 3600;

export const metadata: Metadata = {
    title: "Tremors | Software Engineer",
    description: "Apps, developer tools, and experiments I build because I need them, and share in case you do too.",
    alternates: { canonical: "https://tremors.vercel.app/" },
    openGraph: {
        title: "Tremors | Software Engineer",
        description: "Software I build because I need it, and share in case you do too.",
        url: "https://tremors.vercel.app/",
        type: "website",
        images: ["https://tremors.vercel.app/assets/tremors_github.png"],
    },
    twitter: { card: "summary_large_image", images: ["https://tremors.vercel.app/assets/tremors_github.png"] },
};

async function Projects() {
    const projects = await getHomeProjects();
    return <ProjectGroups projects={projects} categories={PROJECT_CATEGORIES} />;
}

export default function HomePage() {
    return (
        <>
            <Hero />
            <About />
            <Skills />
            <section id="portfolio">
                <div className="container">
                    <h2>Things I&apos;ve Built</h2>
                    <Suspense fallback={<ProjectSkeletons />}>
                        <Projects />
                    </Suspense>
                </div>
            </section>
            <Contact encodedEmail={Buffer.from(personal.email).toString("base64")} />
        </>
    );
}
