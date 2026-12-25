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
import { BlossomMark } from "./BlossomMark";
import { AppDialog } from "./AppDialog";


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
    const [creationError, setCreationError] = useState("");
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
    function closeCreateDialog() {
        if (isCreatingGroup) return;
        setIsCreateMenuOpen(false);
        setIsInviteFormOpen(false);
        setIsDirectInviteFormOpen(false);
        setGroupTitle("");
        setDirectGroupTitle("");
        setSelectedUsers([]);
        setInviteLink(null);
        setIsCopied(false);
        setCreationError("");
    }
    async function handleCreateGroup() {
        if (!groupTitle.trim() || isCreatingGroup) return;

        setIsCreatingGroup(true);
        setCreationError("");

        try {
            const response = await createInviteGroupChat(groupTitle.trim());

            const updatedChats = await getChats();
            setChats(updatedChats);

            const link = `${window.location.origin}/invite/${response.invite_token}`;
            setInviteLink(link);
        } catch (err) {
            console.error("Ошибка создания группы:", err);
            setCreationError("Не удалось создать группу. Попробуйте ещё раз.");
        } finally {
            setIsCreatingGroup(false);
        }
    }
    const directChats = chats.filter(
    (chat) => chat.chat_type === "direct"
    );
    async function handleCreateDirectGroup() {
        if (!directGroupTitle.trim() || selectedUsers.length === 0 || isCreatingGroup) return;
        setIsCreatingGroup(true);
        setCreationError("");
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
            setCreationError("Не удалось создать группу. Попробуйте ещё раз.");
        } finally { setIsCreatingGroup(false); }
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
        <aside className="sidebar">
            <header className="sidebar-header">
                <div className="brand"><span className="brand-mark"><BlossomMark /></span><span>マックス<small>Max Messenger</small></span></div>
                <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Сменить тему">{theme === "dark" ? "☀" : "☾"}</button>
            </header>
            <div className="sidebar-search">
                <input
                    type="text"
                    placeholder="Поиск пользователей..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: "100%", boxSizing: "border-box" }}
                />
            </div>
            <div className="sidebar-list">
                {!searchQuery.trim() && <div className="list-heading">Чаты</div>}
                {searchQuery.trim() ? (
                    <>
                        {isSearching && <p className="sidebar-status">Поиск...</p>}

                        {!isSearching && searchResults.length === 0 && (
                            <p className="sidebar-status">Пользователи не найдены</p>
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
                        {isLoading && <p className="sidebar-status">Загрузка...</p>}
                        {error && <p className="sidebar-alert" role="alert">{error}</p>}
                        {!isLoading && !error && chats.length === 0 && <p className="sidebar-empty">Чатов пока нет</p>}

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

            <div className="sidebar-actions">
                <button className="primary-button create-chat-trigger" onClick={() => setIsCreateMenuOpen(true)}>
                    <span aria-hidden="true">＋</span> Создать чат
                </button>
            </div>
            {(isCreateMenuOpen || isInviteFormOpen || isDirectInviteFormOpen) && (
                <AppDialog title={isCreateMenuOpen ? "Создать чат" : isInviteFormOpen ? "Группа по ссылке" : "Группа с участниками"}
                    onClose={closeCreateDialog}>
                    {isCreateMenuOpen && <div className="creation-options">
                        <p className="dialog-description">Выберите способ создания группы.</p>
                        <button className="creation-option" onClick={() => { setIsCreateMenuOpen(false); setIsInviteFormOpen(true); }}>
                            <span className="option-icon" aria-hidden="true">↗</span>
                            <span><strong>По ссылке-приглашению</strong><small>Поделитесь ссылкой с участниками</small></span>
                        </button>
                        <button className="creation-option" onClick={() => { setIsCreateMenuOpen(false); setIsDirectInviteFormOpen(true); }}>
                            <span className="option-icon" aria-hidden="true">＋</span>
                            <span><strong>Выбрать участников</strong><small>Добавьте людей из личных чатов</small></span>
                        </button>
                    </div>}
                    {isInviteFormOpen && (inviteLink ?
                        <div className="dialog-form">
                            <p className="dialog-description">Группа создана. Скопируйте ссылку для приглашения.</p>
                            <label>Ссылка<input value={inviteLink} readOnly onFocus={e => e.target.select()} /></label>
                            <div className="dialog-actions">
                                <button onClick={async () => {
                                    try { await navigator.clipboard.writeText(inviteLink); setIsCopied(true); }
                                    catch { setCreationError("Не удалось скопировать ссылку. Выделите её вручную."); }
                                }}>{isCopied ? "Скопировано" : "Копировать"}</button>
                                <button className="primary-button" onClick={closeCreateDialog}>Готово</button>
                            </div>
                        </div> :
                        <form className="dialog-form" onSubmit={e => { e.preventDefault(); handleCreateGroup(); }}>
                            <p className="dialog-description">Назовите группу. После создания появится ссылка для приглашения.</p>
                            <label>Название группы<input autoFocus value={groupTitle} onChange={e => setGroupTitle(e.target.value)} required /></label>
                            <div className="dialog-actions">
                                <button type="button" onClick={closeCreateDialog}>Отмена</button>
                                <button className="primary-button" disabled={!groupTitle.trim() || isCreatingGroup}>
                                    {isCreatingGroup ? "Создание..." : "Создать"}
                                </button>
                            </div>
                        </form>
                    )}
                    {isDirectInviteFormOpen && <form className="dialog-form" onSubmit={e => { e.preventDefault(); handleCreateDirectGroup(); }}>
                        <label>Название группы<input autoFocus value={directGroupTitle} onChange={e => setDirectGroupTitle(e.target.value)} required /></label>
                        <fieldset className="participant-list">
                            <legend>Участники</legend>
                            {directChats.length === 0 && <p className="dialog-description">Пока нет личных чатов.</p>}
                            {directChats.map(chat => {
                                const id = chat.other_user_id;
                                const person = id ? usersById[id] : null;
                                if (!id || !person) return null;
                                return <label className="participant-option" key={id}>
                                    <input type="checkbox" checked={selectedUsers.includes(id)} onChange={e => {
                                        const checked = e.target.checked;
                                        setSelectedUsers(prev => checked ? [...prev, id] : prev.filter(item => item !== id));
                                    }} />
                                    <span>{person.name}</span>
                                </label>;
                            })}
                        </fieldset>
                        <div className="dialog-actions">
                            <button type="button" onClick={closeCreateDialog}>Отмена</button>
                            <button className="primary-button" disabled={!directGroupTitle.trim() || !selectedUsers.length || isCreatingGroup}>
                                {isCreatingGroup ? "Создание..." : "Создать группу"}
                            </button>
                        </div>
                    </form>}
                    {creationError && <p className="form-error" role="alert">{creationError}</p>}
                </AppDialog>
            )}
            {chatMenu && <div className="context-menu" role="menu" style={{ position: "fixed", left: Math.max(8, Math.min(chatMenu.x, window.innerWidth - 200)), top: Math.max(8, Math.min(chatMenu.y, window.innerHeight - 100)) }}>
                <button role="menuitem" className="danger" onClick={() => runChatAction("delete", chatMenu.chat)}>Удалить чат</button>
                <button role="menuitem" onClick={() => runChatAction("clear", chatMenu.chat)}>Очистить историю</button>
            </div>}
            {actionError && <p className="sidebar-alert" role="alert">{actionError}</p>}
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