import { useEffect, useRef, type RefObject } from "react";
import type { Message, User } from "../api/types";
import { MessageStatus } from "./MessageStatus";

interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    isGroup: boolean;
    onVisible: (messageId: string, isVisible: boolean) => void;
    rootRef: RefObject<HTMLDivElement | null>;
    senderName: string;
    replyText: string | null;
    readers: User[];
    onOpenMenu: (messageId: string, x: number, y: number) => void;
}

export function MessageBubble({ message, isOwn, isGroup, onVisible, rootRef, senderName, replyText, readers, onOpenMenu }: MessageBubbleProps) {
    const bubbleRef = useRef<HTMLDivElement>(null);
    const date = new Date(message.created_at);
    const time = Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

    useEffect(() => {
        if (isOwn || !bubbleRef.current) return;
        const observer = new IntersectionObserver(([entry]) => {
            onVisible(message.id, entry.isIntersecting && entry.intersectionRatio >= 0.5);
        }, { root: rootRef.current, threshold: 0.5 });
        observer.observe(bubbleRef.current);
        return () => observer.disconnect();
    }, [message.id, isOwn, onVisible, rootRef]);

    if (message.is_deleted) return null;
    return <div ref={bubbleRef} data-message-id={message.id} className={"message-row" + (isOwn ? " own" : "")}>
        <div className="message-content">
            {!isOwn && <div className="message-sender">{senderName}</div>}
            <div className={"message-bubble" + (isOwn ? " own" : "")}
                onContextMenu={e => { e.preventDefault(); onOpenMenu(message.id, e.clientX, e.clientY); }}>
                {replyText && <div className="reply-quote">{replyText}</div>}
                <div className="message-body">{message.content}</div>
                <div className="message-meta">
                    {message.updated_at && <span className="edited-label" title="Сообщение изменено">изм.</span>}
                    <time dateTime={message.created_at} title={date.toLocaleString("ru-RU")}>{time}</time>
                    {isOwn && <MessageStatus read={readers.length > 0} group={isGroup} />}
                </div>
            </div>
        </div>
    </div>;
}
