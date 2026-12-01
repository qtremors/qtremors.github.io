/**
 * The original "magnetic" paragraph: each word is its own span so SiteBehaviors can push it
 * away from the pointer. Rendered on the server; the motion is added on the client.
 */
export function MagnetText({ children, className }: { children: string; className?: string }) {
    const words = children.replace(/\s+/g, " ").trim().split(" ");
    return (
        <p className={`magnet-text${className ? ` ${className}` : ""}`}>
            {words.map((word, index) => (
                <span key={index}>{index > 0 && " "}<span className="magnetic-word">{word}</span></span>
            ))}
        </p>
    );
}
