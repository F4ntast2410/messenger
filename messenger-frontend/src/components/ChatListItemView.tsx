import { NavLink } from "react-router-dom";
import type { ChatListItem, User } from "../api/types";
import { MessageStatus } from "./MessageStatus";

interface ChatListItemProps {
    chat: ChatListItem;
    usersById: Record<string, User>;
    userId: string | undefined;
    onMenu: (chat: ChatListItem, x: number, y: number) => void;
}

function formatListTime(date: Date): string {
    if (Number.isNaN(date.getTime())) return "";
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    if (date.toDateString() === yesterday.toDateString()) return "Вчера";
    return date.toLocaleDateString("ru-RU", {
        day: "numeric", month: "short", ...(date.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {})
    });
}

export function ChatListItemView({ chat, usersById, userId, onMenu }: ChatListItemProps) {
    const title = chat.chat_type === "direct"
        ? usersById[chat.other_user_id ?? ""]?.name ?? "Личный чат"
        : chat.chat_title ?? "Группа";
    const initials = title.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
    const tone = [...chat.chat_id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
    const date = chat.msg_sent_at ? new Date(chat.msg_sent_at) : null;
    const own = !!userId && chat.msg_sender_id === userId && !!chat.msg_id;
    const read = !!chat.last_read_message_id && !!chat.msg_id && chat.last_read_message_id >= chat.msg_id;
    const unread = chat.unread_msg_cnt > 0;
    const prefix = own ? "Вы: " : chat.chat_type !== "direct" && chat.msg_sender_id
        ? (usersById[chat.msg_sender_id]?.name ?? "") + ": " : "";

    return <NavLink className={"chat-list-item" + (unread ? " has-unread" : "")} to={'/chats/' + chat.chat_id}
        onContextMenu={e => { e.preventDefault(); onMenu(chat, e.clientX, e.clientY); }}>
        <span className={'chat-avatar tone-' + tone} aria-hidden="true">{initials}</span>
        <span className="chat-card-text">
            <span className="chat-card-top">
                <strong>{title}</strong>
                {date && <span className="chat-card-meta">
                    {own && <MessageStatus read={read} group={chat.chat_type !== "direct"} />}
                    <time dateTime={chat.msg_sent_at ?? undefined} title={date.toLocaleString("ru-RU")}>{formatListTime(date)}</time>
                </span>}
            </span>
            <span className="chat-card-bottom">
                <span className="chat-preview">{chat.msg_text ? prefix + chat.msg_text : "Сообщений пока нет"}</span>
                {unread && <span className="unread-count" aria-label={'Непрочитанных сообщений: ' + chat.unread_msg_cnt}>
                    {chat.unread_msg_cnt > 999 ? "999+" : chat.unread_msg_cnt}
                </span>}
            </span>
        </span>
    </NavLink>;
}
