/* Original portfolio markup, converted to JSX by a script so classes, icons and badges
   stay exactly as they were. Edit these blocks directly from now on. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type React from "react";
import { OwnerDashboardLink } from "./OwnerDashboardLink";
import { EmailCard } from "./EmailCard";
import { MagnetText } from "./MagnetText";
import { DesktopNav } from "./SiteNav";

export function SiteHeader() {
    return (
        <header className="top-app-bar">
                <Link href="/#home" className="logo" aria-label="Go to homepage">
                    <img src="/assets/logo.gif" alt="Tremors Animated Logo" />
                </Link>
        
                <DesktopNav />
        
                <div className="app-bar-actions">
                    <a href="/nexus" className="icon-button" title="Nexus" aria-label="Open Nexus">
                        <img src="/blackhole-icon.png" alt="Nexus Icon" width="25" height="25" />
                    </a>
        
                    <a href="/terminal" className="icon-button" title="Terminal" aria-label="Open the terminal">
                        <img src="/assets/alien.svg" alt="Terminal Icon" width="25" height="25" />
                    </a>
        
                    <OwnerDashboardLink />

                    <button id="theme-toggle" className="theme-toggle-button" title="Toggle theme" aria-label="Toggle color theme">
                        <img src="/assets/sun.svg" alt="Sun Icon for light mode" className="sun" width="25" height="25" />
                        <img src="/assets/moon.svg" alt="Moon Icon for dark mode" className="moon" width="25" height="25" />
                    </button>
                </div>
            </header>
    );
}

export function Hero() {
    return (
        <section id="home" className="hero">
        
                    <div className="container">
                        <div className="profile-img-wrapper">
                            <img src="/assets/qtremors.svg" alt="Profile Photo of Tremors" loading="eager" />
                        </div>
                        <h1>I build software I want to exist.</h1>
                        <MagnetText>Software I build because I need it, and share in case you do too.</MagnetText>
                        <Link href="/#portfolio" className="extended-fab">View My Work</Link>
                    </div>
                </section>
    );
}

export function About() {
    return (
        <section id="about">
                    <div className="container">
                        <h2>Why I Build</h2>
                        <div className="about-content">
                            <div className="about-text reveal-item reveal-from-bottom">
                                <MagnetText className="about-lead">Most of my projects start with something I want, need, or simply want to understand better.</MagnetText>
                                <MagnetText>I like software that is simple to pick up, quick to get going, and respectful of the people who use it.</MagnetText>
                                <MagnetText>Some projects become daily tools or public releases, others are experiments that taught me something. All of them get the same care.</MagnetText>
                            </div>
                            <div className="about-highlights">
                                <div className="highlight-chip">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24c-2.86-1.21-6.08-1.21-8.94 0L5.65 5.67c-.19-.29-.58-.38-.87-.2-.28.18-.37.54-.22.83L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52zM7 15.25c-.69 0-1.25-.56-1.25-1.25S6.31 12.75 7 12.75s1.25.56 1.25 1.25S7.69 15.25 7 15.25zm10 0c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" /></svg>
                                    Android Apps
                                </div>
                                <div className="highlight-chip">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z" /></svg>
                                    Desktop Apps
                                </div>
                                <div className="highlight-chip">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" /></svg>
                                    Developer Tools
                                </div>
                                <div className="highlight-chip">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" /></svg>
                                    Web Experiments
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
    );
}

export function Skills() {
    return (
        <section id="skills">
                    <div className="container">
                        <h2>Technologies I Build With</h2>
                        <div className="skills-grid">
        
                            <div className="skill-card">
                                <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" /></svg> Languages</h3>
                                <ul>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#E34F26" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white"
                                                alt="HTML5 Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#1572B6" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white"
                                                alt="CSS3 Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#3776AB" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white"
                                                alt="Python Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#3178C6" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white"
                                                alt="TypeScript Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/SQL-003B57?style=flat&logo=postgresql&logoColor=white"
                                                alt="SQL Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#7F52FF" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Kotlin-7F52FF?style=flat&logo=kotlin&logoColor=white"
                                                alt="Kotlin Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#CE422B" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Rust-CE422B?style=flat&logo=rust&logoColor=white"
                                                alt="Rust Badge" /></div>
                                    </li>
                                </ul>
                            </div>
        
                            <div className="skill-card">
                                <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zm.01-2.69l7.37-5.73L21 8.93l-9-7-9 7 1.63 1.27 7.37 5.72z" /></svg> Frameworks &amp; Libraries</h3>
                                <ul>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#009688" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white"
                                                alt="FastAPI Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Django-092E20?style=flat&logo=django&logoColor=white"
                                                alt="Django Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#61DAFB" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB"
                                                alt="React Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Next.js-222222?style=flat&logo=nextdotjs&logoColor=white"
                                                alt="Next.js Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#4285F4" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Jetpack%20Compose-4285F4?style=flat&logo=android&logoColor=white"
                                                alt="Jetpack Compose Badge" /></div>
                                    </li>
                                </ul>
                            </div>
        
                            <div className="skill-card">
                                <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z" /></svg> Databases &amp; ORM</h3>
                                <ul>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#092E20" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Django%20ORM-092E20?style=flat&logo=django&logoColor=white"
                                                alt="Django ORM Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#A63A3A" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/SQLAlchemy-A63A3A?style=flat&logo=python&logoColor=white"
                                                alt="SQLAlchemy Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white"
                                                alt="Prisma Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/SQLite-003B57?style=flat&logo=sqlite&logoColor=white"
                                                alt="SQLite Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#336791" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/PostgreSQL-336791?style=flat&logo=postgresql&logoColor=white"
                                                alt="PostgreSQL Badge" /></div>
                                    </li>
                                </ul>
                            </div>
        
                            <div className="skill-card">
                                <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z" /></svg> AI &amp; Data Science</h3>
                                <ul>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#013243" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/NumPy-013243?style=flat&logo=numpy&logoColor=white"
                                                alt="NumPy Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#150458" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Pandas-150458?style=flat&logo=pandas&logoColor=white"
                                                alt="Pandas Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#11557C" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Matplotlib-11557C?style=flat&logo=python&logoColor=white"
                                                alt="Matplotlib Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#8E75B2" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Gemini%20API-8E75B2?style=flat&logo=googlegemini&logoColor=white"
                                                alt="Gemini API Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#FF6F00" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/TensorFlow-FF6F00?style=flat&logo=tensorflow&logoColor=white"
                                                alt="TensorFlow Badge" /></div>
                                    </li>
                                </ul>
                            </div>
        
                            <div className="skill-card">
                                <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z" /></svg> Tools &amp; Environment</h3>
                                <ul>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#F05032" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Git-F05032?style=flat&logo=git&logoColor=white"
                                                alt="Git Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#F37626" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Jupyter-F37626?style=flat&logo=jupyter&logoColor=white"
                                                alt="Jupyter Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Zed-222222?style=flat&logo=zedindustries&logoColor=white"
                                                alt="Zed Badge" /></div>
                                    </li>
                                    <li>
                                         <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "var(--md-on-surface)" } as React.CSSProperties}><img
                                                 src="https://img.shields.io/badge/Codex-222222?style=flat&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI%2BPHRpdGxlPkNvZGV4PC90aXRsZT48cGF0aCBmaWxsPSJ3aGl0ZSIgZD0iTTkuMDY0IDMuMzQ0YTQuNTc4IDQuNTc4IDAgMDEyLjI4NS0uMzEyYzEgLjExNSAxLjg5MS41NCAyLjY3MyAxLjI3NS4wMS4wMS4wMjQuMDE3LjAzNy4wMjFhLjA5LjA5IDAgMDAuMDQzIDAgNC41NSA0LjU1IDAgMDEzLjA0Ni4yNzVsLjA0Ny4wMjIuMTE2LjA1N2E0LjU4MSA0LjU4MSAwIDAxMi4xODggMi4zOTljLjIwOS41MS4zMTMgMS4wNDEuMzE1IDEuNTk1YTQuMjQgNC4yNCAwIDAxLS4xMzQgMS4yMjMuMTIzLjEyMyAwIDAwLjAzLjExNWMuNTk0LjYwNy45ODggMS4zMyAxLjE4MyAyLjE3LjI4OSAxLjQyNS0uMDA3IDIuNzEtLjg4NyAzLjg1NGwtLjEzNi4xNjZhNC41NDggNC41NDggMCAwMS0yLjIwMSAxLjM4OC4xMjMuMTIzIDAgMDAtLjA4MS4wNzZjLS4xOTEuNTUxLS4zODMgMS4wMjMtLjc0IDEuNDk0LS45IDEuMTg3LTIuMjIyIDEuODQ2LTMuNzExIDEuODM4LTEuMTg3LS4wMDYtMi4yMzktLjQ0LTMuMTU3LTEuMzAyYS4xMDcuMTA3IDAgMDAtLjEwNS0uMDI0Yy0uMzg4LjEyNS0uNzguMTQzLTEuMjA0LjEzOGE0LjQ0MSA0LjQ0MSAwIDAxLTEuOTQ1LS40NjYgNC41NDQgNC41NDQgMCAwMS0xLjYxLTEuMzM1Yy0uMTUyLS4yMDItLjMwMy0uMzkyLS40MTQtLjYxN2E1LjgxIDUuODEgMCAwMS0uMzctLjk2MSA0LjU4MiA0LjU4MiAwIDAxLS4wMTQtMi4yOTguMTI0LjEyNCAwIDAwLjAwNi0uMDU2LjA4NS4wODUgMCAwMC0uMDI3LS4wNDggNC40NjcgNC40NjcgMCAwMS0xLjAzNC0xLjY1MSAzLjg5NiAzLjg5NiAwIDAxLS4yNTEtMS4xOTIgNS4xODkgNS4xODkgMCAwMS4xNDEtMS42Yy4zMzctMS4xMTIuOTgyLTEuOTg1IDEuOTMzLTIuNjE4LjEyMS0uMTQxLjQxMy0uMjUxLjYwMS0uMzMuMjE1LS4wODkuNDMtLjE2NC42NDYtLjIyN2EuMDk4LjA5OCAwIDAwLjA2NS0uMDY2IDQuNTEgNC41MSAwIDAxLjgyOS0xLjYxNSA0LjUzNSA0LjUzNSAwIDAxMS44MzctMS4zODh6bTMuNDgyIDEwLjU2NWEuNjM3LjYzNyAwIDAwMCAxLjI3MmgzLjYzNmEuNjM3LjYzNyAwIDEwMC0xLjI3MmgtMy42MzZ6TTguNDYyIDkuMjNhLjYzNy42MzcgMCAwMC0xLjEwNi42MzFsMS4yNzIgMi4yMjQtMS4yNjYgMi4xMzZhLjYzNi42MzYgMCAxMDEuMDk1LjY0OWwxLjQ1NC0yLjQ1NWEuNjM2LjYzNiAwIDAwLjAwNS0uNjRMOC40NjIgOS4yM3oiIC8%2BCjwvc3ZnPg%3D%3D"
                                                 alt="Codex Badge" /></div>
                                    </li>
                                    <li>
                                        <div className="badge-wrapper" style={{ "--fill": "1", "--bar-color": "#FCC624" } as React.CSSProperties}><img
                                                src="https://img.shields.io/badge/Linux-FCC624?style=flat&logo=linux&logoColor=black"
                                                alt="Linux Badge" /></div>
                                    </li>
                                </ul>
                            </div>
        
                        </div>
                    </div>
                </section>
    );
}

export function Contact({ encodedEmail }: { encodedEmail: string }) {
    return (
        <section id="contact">
                    <div className="container">
                        <h2>Get in Touch</h2>
                        <p className="contact-intro">Got a question, an idea, a bug, or just want to say hi? Write to me. I read everything.</p>
        
                        <div className="contact-grid">
                            <EmailCard encoded={encodedEmail} />
        
                            <a href="https://github.com/qtremors" target="_blank" rel="noopener noreferrer"
                                className="contact-card github">
                                <div className="icon-box">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                                        fill="currentColor">
                                        <path
                                            d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.046.138 3.003.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.197-6.091 8.197-11.387C24 5.373 18.626 0 12 0Z" />
                                    </svg>
                                </div>
                                <div className="info">
                                    <h3>GitHub</h3>
                                    <p>Check out my code</p>
                                </div>
                            </a>
        
        
                        </div>
                    </div>
                </section>
    );
}

export function Footer() {
    return (
        <footer>
                <div className="container">
                    <p>&copy; 2026 Tremors. You know you can build things, right?</p>
                    <nav className="footer-links" aria-label="Other links">
                        <a href="https://github.com/qtremors" target="_blank" rel="noopener noreferrer">GitHub</a>
                        <a href="/nexus">Nexus</a>
                    </nav>
                </div>
            </footer>
    );
}
