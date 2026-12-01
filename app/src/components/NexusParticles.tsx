"use client";

import Particles, { ParticlesProvider, type IParticlesProps } from "@tsparticles/react-current";
import { tsParticles, type Engine } from "@tsparticles/engine";

// Bridge the unchanged Nexus component to the particle engine's current provider API.
let initialized: Promise<void> | undefined;
export function initParticlesEngine(register: (engine: Engine) => Promise<void>) {
    initialized ??= register(tsParticles).catch((error: unknown) => {
        initialized = undefined;
        throw error;
    });
    return initialized;
}
const ready = async () => { await initialized; };

export default function NexusParticles(props: IParticlesProps) {
    return <ParticlesProvider init={ready}><Particles {...props} /></ParticlesProvider>;
}
