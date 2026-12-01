"use client";
import { useEffect, useRef } from "react";

/**
 * The 404 scene: the yarn ball is the "0", its thread unspools across the card, and a cat
 * peeks over the edge to bat at it. The cat's eyes follow the pointer. Drawn in SVG so it
 * stays sharp, small, and in the page's theme colors.
 */
export function NotFoundScene() {
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const pupils = Array.from(svg.querySelectorAll<SVGCircleElement>(".nf-pupil"));
        let frame = 0;
        const onMove = (event: PointerEvent) => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                for (const pupil of pupils) {
                    const eye = pupil.parentElement?.querySelector<SVGCircleElement>(".nf-eye");
                    if (!eye) continue;
                    const box = eye.getBoundingClientRect();
                    const dx = event.clientX - (box.left + box.width / 2);
                    const dy = event.clientY - (box.top + box.height / 2);
                    const angle = Math.atan2(dy, dx);
                    const reach = Math.min(2.2, Math.hypot(dx, dy) / 60);
                    pupil.setAttribute("transform", `translate(${(Math.cos(angle) * reach).toFixed(2)} ${(Math.sin(angle) * reach).toFixed(2)})`);
                }
            });
        };
        window.addEventListener("pointermove", onMove);
        return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
    }, []);

    return (
        <svg ref={svgRef} className="nf-scene" viewBox="0 0 320 210" role="img" aria-label="A cat batting at a ball of yarn that forms the 0 in 404">
            {/* Thread unspooling from the ball */}
            <path className="nf-thread" d="M160 118 C 150 160, 90 150, 70 178 S 20 196, 8 192" />

            {/* The 4s */}
            <text className="nf-digit" x="58" y="128" textAnchor="middle">4</text>
            <text className="nf-digit" x="262" y="128" textAnchor="middle">4</text>

            {/* Yarn ball as the 0 */}
            <g className="nf-ball">
                <g className="nf-ball-spin">
                    <circle cx="160" cy="88" r="40" className="nf-yarn" />
                    <path className="nf-yarn-line" d="M124 70 C 145 60, 175 60, 196 72" />
                    <path className="nf-yarn-line" d="M121 86 C 145 74, 178 76, 199 90" />
                    <path className="nf-yarn-line" d="M124 104 C 146 92, 176 94, 196 106" />
                    <path className="nf-yarn-line" d="M140 52 C 128 74, 130 104, 146 124" />
                    <path className="nf-yarn-line" d="M176 52 C 190 74, 190 104, 174 124" />
                </g>
            </g>

            {/* Plant, swaying */}
            <g className="nf-plant">
                <path className="nf-leaf" d="M292 182 C 280 160, 286 146, 300 140 C 302 156, 298 170, 292 182 Z" />
                <path className="nf-leaf" d="M292 182 C 306 166, 316 164, 318 150 C 304 150, 296 166, 292 182 Z" />
                <path className="nf-leaf" d="M292 182 C 276 176, 268 166, 266 156 C 280 158, 288 168, 292 182 Z" />
            </g>
            <path className="nf-pot" d="M280 182 h24 l-3 20 h-18 z" />

            {/* Cat peeking over the edge */}
            <g className="nf-cat">
                <g className="nf-ear-left"><path className="nf-cat-body" d="M106 178 L112 150 L126 168 Z" /></g>
                <g className="nf-ear-right"><path className="nf-cat-body" d="M150 168 L164 150 L170 178 Z" /></g>
                <ellipse className="nf-cat-body" cx="138" cy="192" rx="38" ry="28" />
                <g><circle className="nf-eye" cx="125" cy="186" r="5.5" /><circle className="nf-pupil" cx="125" cy="186" r="2.6" /></g>
                <g><circle className="nf-eye" cx="151" cy="186" r="5.5" /><circle className="nf-pupil" cx="151" cy="186" r="2.6" /></g>
                <path className="nf-nose" d="M135 195 h6 l-3 3 z" />
                <path className="nf-whisker" d="M118 197 h-16 M118 201 l-15 4 M158 197 h16 M158 201 l15 4" />
                {/* Paw that swipes at the ball */}
                <g className="nf-paw"><ellipse className="nf-cat-body" cx="172" cy="170" rx="9" ry="13" /></g>
            </g>
        </svg>
    );
}
