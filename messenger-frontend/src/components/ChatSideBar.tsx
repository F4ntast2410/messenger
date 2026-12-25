import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { ChatListItem, Message, MessageReadPayload, SearchUserResult, User } from "../api/types";
import { ChatListItemView } from "./ChatListItemView";
import { useSocket } from "../context/WebSocketContext";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { applyMessage } from "../utils/chats";
import { createDirectChat, createGroupChat, createInviteGroupChat, getChats, clearChatHistory, deleteChat } from "../api/chats";
import { searchUsers } from "../api/users";
import { UserCard } from "./UserCard";
import { UserProfileModal } from "./UserProfileModal";
import { OwnProfileModal } from "./OwnProfileModal";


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
    const { user, logout } = useAuth();
    const [profileOpen, setProfileOpen] = useState(false);
    const [chatMenu, setChatMenu] = useState<{ chat: ChatListItem; x: number; y: number } | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [theme, setTheme] = useState(() => localStorage.getItem("theme") ?? "light");
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("theme", theme);
    }, [theme]);
    useEffect(() => {
        if (!chatMenu) return;
        const close = () => setChatMenu(null);
        const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
        document.addEventListener("click", close);
        document.addEventListener("keydown", key);
        return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", key); };
    }, [chatMenu]);
    async function runChatAction(kind: "delete" | "clear", chat: ChatListItem) {
        setChatMenu(null);
        if (!window.confirm(kind === "delete" ? "Удалить чат из вашего списка?" : "Очистить историю для вас?")) return;
        try {
            if (kind === "delete") {
                await deleteChat(chat.chat_id);
                setChats(prev => prev.filter(c => c.chat_id !== chat.chat_id));
                if (chatId === chat.chat_id) navigate("/chats");
            } else {
                await clearChatHistory(chat.chat_id);
                setChats(await getChats());
                if (chatId === chat.chat_id) window.location.reload();
            }
            setActionError(null);
        } catch { setActionError("Не удалось выполнить действие с чатом"); }
    }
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

    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const searchRequestId = useRef(0);
    const [selectedUser, setSelectedUser] = useState<SearchUserResult | null>(null);

    useEffect(() => {
        const query = searchQuery.trim();

        if (!query) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }

        const requestId = ++searchRequestId.current;

        setIsSearching(true);

        const timeout = setTimeout(async () => {
            try {
                const users = await searchUsers(query);

                if (requestId === searchRequestId.current) {
                    setSearchResults(users);
                }
            } catch (err) {
                if (requestId === searchRequestId.current) {
                    console.error("Ошибка поиска пользователей:", err);
                    setSearchResults([]);
                }
            } finally {
                if (requestId === searchRequestId.current) {
                    setIsSearching(false);
                }
            }
        }, 350);

        return () => clearTimeout(timeout);
    }, [searchQuery]);
    
    useEffect(() => {
    return subscribe((event) => {
        if (event.type === "NEW_MESSAGE") {
            const msg = event.payload as Message;
            const isUnread = event.sender_id !== user?.id;
            setChats((prev) => applyMessage(prev, msg, isUnread));
            return;
        }
        if (event.type === "CHAT_CREATED") {
            getChats().then(setChats).catch(() => {});
            return;
        }
        if (event.type === "MESSAGE_CHANGED") {
            getChats().then(setChats).catch(() => {});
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
    async function handleSendMessage() {
        if (!selectedUser) return;

        const existingChat = chats.find(
            (chat) =>
                chat.chat_type === "direct" &&
                chat.other_user_id === selectedUser.id
        );

        if (existingChat) {
            navigate(`/chats/${existingChat.chat_id}`);
            setSelectedUser(null);
            return;
        }

        try {
            const response = await createDirectChat(selectedUser.id);

            const updatedChats = await getChats();
            setChats(updatedChats);

            navigate(`/chats/${response.chat_id}`);
            setSelectedUser(null);
        } catch (err) {
            console.error("Ошибка создания личного чата:", err);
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
            <header className="sidebar-header">
                <div className="brand"><span className="brand-mark">桜</span><span>Сакура<small>Мессенджер</small></span></div>
                <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Сменить тему">{theme === "dark" ? "☀" : "☾"}</button>
            </header>
            <div style={{ padding: 12 }}>
                <input
                    type="text"
                    placeholder="Поиск пользователей..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: "100%", boxSizing: "border-box" }}
                />
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                {searchQuery.trim() ? (
                    <>
                        {isSearching && <p>Поиск...</p>}

                        {!isSearching && searchResults.length === 0 && (
                            <p>Пользователи не найдены</p>
                        )}

                        {searchResults.map((result) => (
                            <UserCard
                                key={result.id}
                                user={result}
                                onClick={(user) => setSelectedUser(user)}
                            />
                        ))}
                    </>
                ) : (
                    <>
                        {isLoading && <p>Загрузка...</p>}
                        {error && <p>{error}</p>}
                        {!isLoading && !error && chats.length === 0 && <p>Чатов пока нет</p>}

                        {chats.map((chat) => (
                            <ChatListItemView
                                key={chat.chat_id}
                                chat={chat}
                                usersById={usersById}
                                userId={user?.id}
                                onMenu={(chat, x, y) => setChatMenu({ chat, x, y })}
                            />
                        ))}
                    </>
                )}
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
            {chatMenu && <div className="context-menu" role="menu" style={{ position: "fixed", left: Math.max(8, Math.min(chatMenu.x, window.innerWidth - 200)), top: Math.max(8, Math.min(chatMenu.y, window.innerHeight - 100)) }}>
                <button role="menuitem" className="danger" onClick={() => runChatAction("delete", chatMenu.chat)}>Удалить чат</button>
                <button role="menuitem" onClick={() => runChatAction("clear", chatMenu.chat)}>Очистить историю</button>
            </div>}
            {actionError && <p role="alert">{actionError}</p>}
            <footer className="sidebar-footer"><button onClick={() => setProfileOpen(true)}>{user?.name ?? "Профиль"}</button><button onClick={() => logout()}>Выйти</button></footer>
            {profileOpen && <OwnProfileModal onClose={() => setProfileOpen(false)} />}
            {selectedUser && (
                <UserProfileModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onSendMessage={handleSendMessage}
                />
            )}
        </aside>
    );
}