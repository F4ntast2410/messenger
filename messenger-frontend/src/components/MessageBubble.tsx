import { useEffect, useRef, type RefObject } from "react";
import type { Message } from "../api/types";

interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    onVisible: (messageId: string, isVisible: boolean) => void;
    rootRef: RefObject<HTMLDivElement | null>;
    readBy: number;
}

export function MessageBubble({
    message,
    isOwn,
    onVisible,
    rootRef,
    readBy
}: MessageBubbleProps) {
    const bubbleRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (isOwn) return;

        const element = bubbleRef.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                onVisible(
                    message.id,
                    entry.isIntersecting && entry.intersectionRatio >= 0.5
                );
            },
            {
                root: rootRef.current,
                threshold: 0.5,
            }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [message.id, isOwn, onVisible, rootRef]);

    return (
        <div
            ref={bubbleRef}
            data-message-id={message.id}
            style={{
                textAlign: isOwn ? "right" : "left",
                marginBottom: 15
            }}
        >
            <span style={{
                background: "#eee",
                padding: "6px 10px",
                borderRadius: 8
            }}>
                {message.is_deleted
                    ? "Сообщение удалено"
                    : message.content}
            </span>
                {isOwn && (
                    <span style={{
                        color: readBy > 0 ? "#2697E8" : "#888",
                        fontSize: 12
                    }}>
                        {readBy > 0 ? "✓✓" : "✓"}
                    </span>
                )}
        </div>
    );
}