export function TerminalLoadingSkeleton() {
    return (
        <div className="h-screen bg-black flex flex-col items-center justify-center">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-3 h-3 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-3 h-3 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
            <p className="text-sm text-[#bdb6c5] mt-4 animate-pulse">Loading terminal...</p>
        </div>
    );
}
