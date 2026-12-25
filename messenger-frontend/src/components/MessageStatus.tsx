interface MessageStatusProps {
    read: boolean;
    group?: boolean;
}

export function MessageStatus({ read, group = false }: MessageStatusProps) {
    const label = read ? (group ? "Прочитано участником" : "Прочитано") : "Отправлено";
    return <span className={"message-status" + (read ? " is-read" : "")} role="img" aria-label={label} title={label}>
        <svg viewBox="0 0 24 16" fill="none" aria-hidden="true">
            {read && <path d="M2 8.5 5.5 12 13 4" />}
            <path d={read ? "M9 8.5 12.5 12 21 3.5" : "M5 8.5 9 12 18 3.5"} />
        </svg>
    </span>;
}
