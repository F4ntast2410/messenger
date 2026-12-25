import { NavLink } from "react-router-dom";
import type { ChatListItem, User } from "../api/types";

interface ChatListItemProps {
    chat: ChatListItem;
    usersById: Record<string, User>;
    userId: string | undefined;
    onMenu: (chat: ChatListItem, x: number, y: number) => void;
}

export function ChatListItemView({ chat, usersById, userId, onMenu }: ChatListItemProps) {
    const title = chat.chat_type === "direct"
        ? usersById[chat.other_user_id ?? ""]?.name ?? "Личный чат"
        : chat.chat_title ?? "Группа";
    const initials = title.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
    const tone = [...chat.chat_id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
    const date = chat.msg_sent_at ? new Date(chat.msg_sent_at) : null;
    const time = date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString() === new Date().toLocaleDateString()
            ? date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
            : date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
        : "";
    const prefix = chat.msg_sender_id === userId ? "Вы: " :
        chat.chat_type !== "direct" && chat.msg_sender_id
            ? (usersById[chat.msg_sender_id]?.name ?? "") + ": " : "";
    return <NavLink className="chat-list-item" to={'/chats/' + chat.chat_id}
        onContextMenu={e => { e.preventDefault(); onMenu(chat, e.clientX, e.clientY); }}>
        <span className={'chat-avatar tone-' + tone} aria-hidden="true">{initials}</span>
        <span className="chat-card-text">
            <span className="chat-card-top"><strong>{title}</strong><time>{time}</time></span>
            <span className="chat-card-bottom"><span className="chat-preview">{chat.msg_text ? prefix + chat.msg_text : "Сообщений пока нет"}</span>
                {chat.unread_msg_cnt > 0 && <span className="unread-count">{chat.unread_msg_cnt}</span>}
            </span>
        </span>
    </NavLink>;
}
