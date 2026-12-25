export function BlossomMark({ className = "" }: { className?: string }) {
    return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        {[0, 72, 144, 216, 288].map(angle =>
            <path key={angle} d="M24 25 C17 21 13 13 18 7 C20 4 23 5 24 8 C26 4 30 4 32 8 C36 15 30 22 24 25Z"
                transform={'rotate(' + angle + ' 24 24)'} fill="currentColor" />
        )}
        <circle cx="24" cy="24" r="3" fill="var(--flower-center, #fff4e8)" />
    </svg>;
}
