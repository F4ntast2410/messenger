import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useMatch } from "react-router-dom";
import { getChats } from "../api/chats";
import type { ChatListItem, Message } from "../api/types";
import { WebSocketProvider } from "../context/WebSocketContext";
import { BlossomMark } from "../components/BlossomMark";
import { ChatSideBarView } from "../components/ChatSideBar";
import { applyMessage, isNewerMessage } from "../utils/chats";
import { getUsersByIDs } from "../api/users";
import type { User } from "../api/types";

export function ChatsPage() {
    const isChatList = useMatch("/chats");
    const [chats, setChats] = useState<ChatListItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [usersById, setUsersById] = useState<Record<string, User>>({});
    const requestedUserIDs = useRef(new Set<string>());
    function onMessageSent(msg: Message) {
        setChats((prev) => applyMessage(prev, msg, false));
    }
    function onMessageRead(messageId: string, chatId: string) {
        setChats((prev) => {
            const chat = prev.find((c) => c.chat_id === chatId);
            if (!chat) {return prev;}

            if (chat.msg_id && !isNewerMessage(chat.msg_id, messageId)) {
                    const updated: ChatListItem = {
                    ...chat,
                    unread_msg_cnt: 0,
                };
                return prev.map((c) =>
                    c.chat_id === chat.chat_id ? updated : c
                );
            }
            return prev;
        });
    }
    const loadUsers = useCallback(async (userIDs: string[]) => {
        const missingIDs = [...new Set(userIDs)].filter(
            (id) => !requestedUserIDs.current.has(id)
        );

        if (missingIDs.length === 0) return;

        missingIDs.forEach((id) => requestedUserIDs.current.add(id));

        try {
            const users = await getUsersByIDs(missingIDs);

            setUsersById((prev) => {
                const updated = { ...prev };

                users.forEach((user) => {
                    updated[user.id] = user;
                });

                return updated;
            });
        } catch (err) {
            missingIDs.forEach((id) => requestedUserIDs.current.delete(id));
            console.error("Ошибка при загрузке пользователей:", err);
        }
    }, []);
    useEffect(() => {
        const userIDs = chats.flatMap((chat) => [
            chat.msg_sender_id,
            chat.other_user_id,
        ]).filter((id): id is string => id !== null);

        loadUsers(userIDs);
    }, [chats, loadUsers]);
    useEffect(() => {
        (async () => {
            setIsLoading(true);
            try {
                const chatList = await getChats();
                setChats(chatList);
            } catch {
                setError('Ошибка при загрузке списка чатов');
            } finally {
                setIsLoading(false);
            }

        })();

    }, [])

    useEffect(() => {
        // Hidden chats may receive a new message while outside the socket subscription.
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") getChats().then(setChats).catch(() => {});
        }, 30000);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className={isChatList ? "messenger-layout showing-list" : "messenger-layout showing-chat"} style={{ display: "flex", height: "100vh" }}>
            <WebSocketProvider chatIds={chats.map((c) => c.chat_id)}>
                <ChatSideBarView
                    chats={chats}
                    setChats={setChats}
                    isLoading={isLoading}
                    error={error}
                    usersById={usersById}
                />

                <main style={{ flex: 1 }}>
                    {isChatList ? <div className="welcome">
                        <span className="welcome-mark"><BlossomMark /></span>
                        <h1>マックス</h1>
                        <p>Выберите чат, чтобы начать общение</p>
                    </div> : <Outlet context={{ onMessageSent, onMessageRead, usersById, loadUsers, chats, onMessageChanged: () => getChats().then(setChats).catch(() => {}) }} />}
                </main>
            </WebSocketProvider>
        </div>
    );
}