import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { ChatListItem, Message, MessageReadPayload, User } from "../api/types";
import { ChatListItemView } from "./ChatListItemView";
import { useSocket } from "../context/WebSocketContext";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { applyMessage } from "../utils/chats";
import { createGroupChat, createInviteGroupChat, getChats } from "../api/chats";


interface ChatSideBarProps {
    chats: ChatListItem[];
    setChats: Dispatch<SetStateAction<ChatListItem[]>>;
    isLoading: boolean;
    error: string | null;
    usersById: Record<string, User>;
}

export function ChatSideBarView({chats, setChats, isLoading, error, usersById}: ChatSideBarProps) {
    const { subscribe } = useSocket();
    const { chatId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
    const [isInviteFormOpen, setIsInviteFormOpen] = useState(false);
    const [groupTitle, setGroupTitle] = useState("");
    const [isCreatingGroup, setIsCreatingGroup] = useState(false);
    const [inviteLink, setInviteLink] = useState<string | null>(null);
    const [isCopied, setIsCopied] = useState(false);

    const [isDirectInviteFormOpen, setIsDirectInviteFormOpen] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [directGroupTitle, setDirectGroupTitle] = useState("");
    
    useEffect(() => {
    return subscribe((event) => {
        if (event.type === "NEW_MESSAGE") {
            const msg = event.payload as Message;
            const isUnread = event.sender_id !== user?.id;
            setChats((prev) => applyMessage(prev, msg, isUnread));
            return;
        }
        if (event.type === "MESSAGE_READ") {
            const payload = event.payload as MessageReadPayload;
            const msgId = payload.message_id;
            const senderId = event.sender_id;
            if (senderId !== user?.id) {
                setChats((prev) => {
                    const existing = prev.find((c) => c.chat_id === event.chat_id);
                    if (!existing) return prev;
                    if (existing.last_read_message_id && existing.last_read_message_id >= msgId) return prev;
                    const updated: ChatListItem = {
                        ...existing,
                        last_read_message_id: msgId,
                    };
                    return prev.map((c) =>
                        c.chat_id === event.chat_id ? updated : c
                    );
                });
                return;
            }
        } 
    });
}, [subscribe, chatId, user?.id]);
    async function handleCreateGroup() {
        if (!groupTitle.trim() || isCreatingGroup) return;

        setIsCreatingGroup(true);

        try {
            const response = await createInviteGroupChat(groupTitle.trim());

            const updatedChats = await getChats();
            setChats(updatedChats);

            const link = `${window.location.origin}/invite/${response.invite_token}`;
            setInviteLink(link);
        } catch (err) {
            console.error("Ошибка создания группы:", err);
        } finally {
            setIsCreatingGroup(false);
        }
    }
    const directChats = chats.filter(
    (chat) => chat.chat_type === "direct"
    );
    async function handleCreateDirectGroup() {
        if (!directGroupTitle.trim() || selectedUsers.length === 0) return;
        try {
            const response = await createGroupChat(
                directGroupTitle.trim(),
                selectedUsers
            );

            const updatedChats = await getChats();
            setChats(updatedChats);
            
            navigate(`/chats/${response.chat_id}`);
            setIsDirectInviteFormOpen(false);
            setDirectGroupTitle("");
            setSelectedUsers([]);

        } catch (err) {
            console.error("Ошибка создания группы:", err);
        }
    }
    return (
        <aside style={{
            width: 300,
            borderRight: "1px solid #ccc",
            display: "flex",
            flexDirection: "column",
            height: "100%",
            minHeight: 0
        }}>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                {isLoading && <p>Загрузка...</p>}
                {error && <p>{error}</p>}
                {!isLoading && !error && chats.length === 0 && <p>Чатов пока нет</p>}

                {chats.map((chat) => (
                    <ChatListItemView
                        key={chat.chat_id}
                        chat={chat}
                        usersById={usersById}
                        userId={user?.id}
                    />
                ))}
            </div>

            <div style={{ padding: 12, borderTop: "1px solid #ccc" }}>
                {!isCreateMenuOpen && !isInviteFormOpen && !isDirectInviteFormOpen && (
                <button
                    style={{ width: "100%" }}
                    onClick={() => setIsCreateMenuOpen(prev => !prev)}
                >
                    Создать чат
                </button>
                )} 

                {isCreateMenuOpen && (
                    <div>
                        <button onClick={() => {
                            setIsCreateMenuOpen(false);
                            setIsInviteFormOpen(true);
                        }}>
                            По ссылке-приглашению
                        </button>

                        <button
                            onClick={() => {
                                setIsCreateMenuOpen(false);
                                setIsDirectInviteFormOpen(true);
                            }}
                            >
                            Пригласить из личных чатов
                        </button>
                        <button onClick={() => {
                            setIsCreateMenuOpen(false);
                            setIsInviteFormOpen(false);
                            setIsDirectInviteFormOpen(false);
                        }}>
                            Назад
                        </button>
                    </div>
                )}
                {isInviteFormOpen && (
                    <div>
                        {inviteLink ? (
                            <>
                                <p>Группа создана!</p>

                                <input
                                    value={inviteLink}
                                    readOnly
                                />

                                <button onClick={async () => {
                                    await navigator.clipboard.writeText(inviteLink);
                                    setIsCopied(true);
                                }}>
                                    {isCopied ? "Скопировано!" : "Копировать"}
                                </button>

                                <button onClick={() => {
                                    setIsInviteFormOpen(false);
                                    setGroupTitle("");
                                    setInviteLink(null);
                                    setIsCopied(false);
                                }}>
                                    Готово
                                </button>
                            </>
                        ) : (
                            <>
                                <input
                                    type="text"
                                    placeholder="Название группы"
                                    value={groupTitle}
                                    onChange={(e) => setGroupTitle(e.target.value)}
                                />

                                <button
                                    disabled={!groupTitle.trim() || isCreatingGroup}
                                    onClick={handleCreateGroup}
                                >
                                    {isCreatingGroup ? "Создание..." : "Создать"}
                                </button>

                                <button onClick={() => {
                                    setIsInviteFormOpen(false);
                                    setGroupTitle("");
                                }}>
                                    Отмена
                                </button>
                            </>
                        )}
                    </div>
                )}
                {isDirectInviteFormOpen && (
                    <div>
                        <h3>Пригласить участников</h3>
                        <input
                        type="text"
                        placeholder="Название группы"
                        value={directGroupTitle}
                        onChange={(e) => setDirectGroupTitle(e.target.value)}
                        />
                        {directChats.map((chat) => {
                        const otherUserId = chat.other_user_id;
                        if (!otherUserId) return null;

                        const otherUser = usersById[otherUserId];
                        if (!otherUser) return null;
                        return (
                            <label key={otherUserId}>
                            <input
                                type="checkbox"
                                checked={selectedUsers.includes(otherUserId)}
                                onChange={(e) => {
                                if (e.target.checked) {
                                    setSelectedUsers((prev) => [...prev, otherUserId]);
                                } else {
                                    setSelectedUsers((prev) =>
                                    prev.filter((id) => id !== otherUserId)
                                    );
                                }
                                }}
                            />
                            {otherUser.name}
                            </label>
                        );
                        
                        })}
                        <button
                            disabled={!directGroupTitle.trim() || selectedUsers.length === 0}
                            onClick={handleCreateDirectGroup}
                        >
                            Создать группу
                        </button>
                    </div>
                    )}
            </div>
        </aside>
    );
}