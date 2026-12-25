import { Link } from "react-router-dom";
import type { ChatListItem, User } from "../api/types";

interface ChatListItemProps {
    chat: ChatListItem;
    usersById: Record<string, User>;
    userId: string | undefined;
    onMenu: (chat: ChatListItem, x: number, y: number) => void;
}

export function ChatListItemView({ chat, usersById, userId, onMenu }: ChatListItemProps) {

    return (
        <Link className="chat-list-item" onContextMenu={e => { e.preventDefault(); onMenu(chat, e.clientX, e.clientY); }} to={`/chats/${chat.chat_id}`}
              style={{ display: "block", padding: 12, textDecoration: "none", color: "inherit" }}>
            <strong>
                {chat.chat_type === "direct"
                    ? usersById[chat.other_user_id ?? ""]?.name ?? "Загрузка пользователя..."
                    : chat.chat_title ?? "Группа"}
            </strong>
            <div>{chat.msg_text ?? "Сообщений пока нет"}</div>
            {chat.msg_sender_id === userId &&
                chat.msg_id &&
                chat.last_read_message_id &&
                (
                    <span style={{
                        color: (chat.last_read_message_id >= chat.msg_id) ? "#2697E8" : "#888",
                        fontSize: 12
                    }}>
                        {(chat.last_read_message_id >= chat.msg_id) ? "✓✓" : "✓"}
                    </span>
                )
            }
            {chat.chat_type !== "direct" && chat.msg_sender_id && (
                <div>
                    {usersById[chat.msg_sender_id]?.name ?? "Загрузка пользователя..."}
                </div>
            )}
            {chat.unread_msg_cnt > 0 && <span>{chat.unread_msg_cnt}</span>}
        </Link>
    );
}