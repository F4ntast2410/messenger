import { useEffect, useRef, type RefObject } from "react";
import type { Message, User } from "../api/types";

interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    onVisible: (messageId: string, isVisible: boolean) => void;
    rootRef: RefObject<HTMLDivElement | null>;
    senderName: string;
    replyText: string | null;
    readers: User[];
    onOpenMenu: (messageId: string, x: number, y: number) => void;
}

export function MessageBubble({
    message,
    isOwn,
    onVisible,
    rootRef,
    senderName,
    replyText,
    readers,
    onOpenMenu
}: MessageBubbleProps) {
    const bubbleRef = useRef<HTMLDivElement | null>(null);
    const messageTime = new Date(message.created_at).toLocaleTimeString(
        "ru-RU",
        {
            hour: "2-digit",
            minute: "2-digit"
        }
    );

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

            {!isOwn && (
                <div style={{ fontSize: 12, marginBottom: 4 }}>
                    {senderName}
                </div>
            )}
            {replyText && <div className="reply-quote">{replyText}</div>}
            <span className={isOwn ? "message-bubble own" : "message-bubble"}
                 onContextMenu={(e) => {
                    e.preventDefault();
                    onOpenMenu(message.id, e.clientX, e.clientY);
                }}
            >
                {message.is_deleted
                    ? "Сообщение удалено"
                    : message.content}
            </span>


            <span style={{
                fontSize: 11,
                color: "#888",
                marginLeft: 6
            }}>
                {messageTime}{message.updated_at && !message.is_deleted ? " · изм." : ""}
            </span>
            {isOwn && (
                <span style={{
                    color: readers.length > 0 ? "#2697E8" : "#888",
                    fontSize: 12
                }}>
                    {readers.length > 0 ? "✓✓" : "✓"}
                </span>
            )}
        </div>
    );
}