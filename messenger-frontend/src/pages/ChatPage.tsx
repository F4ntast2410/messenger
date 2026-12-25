import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type SubmitEvent } from "react";
import type { Message, MessageMenuPosition, MessageReadPayload, User, ChatListItem } from "../api/types";
import { getChatMembers, getMessages, markMessagesAsRead, sendMessage, editMessage, deleteMessage } from "../api/chats";
import { getUserById } from "../api/users"
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { MessageBubble } from "../components/MessageBubble";
import { useSocket } from "../context/WebSocketContext";
import { isNewerMessage } from "../utils/chats";
import { MessageContextMenu } from "../components/MessageContextMenu";
import { DeleteMessageDialog } from "../components/DeleteMessageDialog";

type ReadQueue = {
    lastMarkedRead: string | null;
    pendingRead: string | null;
    isProcessing: boolean;
    processingRead: string | null;
};
type ChatOutletContext = {
    chats: ChatListItem[];
    onMessageSent: (msg: Message) => void;
    onMessageChanged: () => void;
    onMessageRead: (messageId: string, chatId: string) => void;
    usersById: Record<string, User>;
    loadUsers: (userIDs: string[]) => Promise<void>;
};

export function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [sendError, setSendError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [content, setContent] = useState('');
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const [editing, setEditing] = useState<Message | null>(null);
    const { chatId } = useParams();
    const [typingUser, setTypingUser] = useState<string | null>(null);

    const [visibleMessages, setVisibleMessages] = useState<Set<string>>(
        () => new Set()
    );

    const [messagesChatId, setMessagesChatId] = useState<string | null>(null);
    const readQueues = useRef(new Map<string, ReadQueue>());
    const messagesContainerRef = useRef<HTMLDivElement | null>(null);
    const [readCursors, setReadCursors] = useState<Record<string, string>>({});
    const [initialReadMessageId, setInitialReadMessageId] = useState<string | null>(null);
    const [isInitialPositioned, setIsInitialPositioned] = useState(false);
    const [isLocatingInitialRead, setIsLocatingInitialRead] = useState(false);

    const typingTimeout = useRef<number | null>(null);
    const lastTypingSent = useRef(0);
    const { subscribe, send } = useSocket();
    const limit = 30

    const { user } = useAuth();
    const ordered = [...messages].reverse();
    const nearBottom = useRef(true);

    const {
        chats,
        onMessageSent,
        onMessageChanged,
        onMessageRead,
        usersById,
        loadUsers
    } = useOutletContext<ChatOutletContext>();
    const [deleteTarget, setDeleteTarget] = useState<Message | null>(null);
    const [deletePending, setDeletePending] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [menuPosition, setMenuPosition] =
    useState<MessageMenuPosition | null>(null);

    useEffect(() => {
        const senderIDs = [...new Set(
            messages.map((message) => message.sender_id)
        )];

        loadUsers(senderIDs);
    }, [messages, loadUsers]);

    function getReadQueue(chatId: string): ReadQueue {
        let queue = readQueues.current.get(chatId);

        if (!queue) {
            queue = {
                lastMarkedRead: null,
                pendingRead: null,
                isProcessing: false,
                processingRead: null,
            };

            readQueues.current.set(chatId, queue);
        }

        return queue;
    }

    useEffect(() => {
        let isCanceled = false;
        setReadCursors({});
        setVisibleMessages(() => new Set());
        setMessagesChatId(null);
        setError(null);
        nearBottom.current = true;
        setMessages([]);
        setReplyTo(null);
        setEditing(null);
        setContent("");
        setMenuPosition(null);
        setDeleteTarget(null);
        setDeleteError("");
        setIsLoading(false);
        setHasMore(true);
        setIsLoadingMore(false);
        setInitialReadMessageId(null);
        setIsInitialPositioned(false);
        setIsLocatingInitialRead(false);
        if (!chatId) return;
        setIsLoading(true);
        (async () => {
            try {
                const [messageList, membersList] = await Promise.all([
                    getMessages(chatId, limit),
                    getChatMembers(chatId)
                ]);
                if (!isCanceled){
                    setMessagesChatId(chatId);
                    setMessages(messageList);
                    const cursor: Record<string, string> = membersList.reduce((acc, member) => {
                        if (member.last_read_message_id !== null) {
                            acc[member.user_id] = member.last_read_message_id;
                        }
                        return acc;
                    }, {} as Record<string, string>);
                    const ownMember = membersList.find(
                        (member) => member.user_id === user?.id
                    );

                    setInitialReadMessageId(ownMember?.last_read_message_id ?? null);
                    setReadCursors((prev) => {
                        const next = { ...prev };
                        let isChanged = false;
                        Object.keys(cursor).forEach(key => {
                            if (!next[key] || isNewerMessage(cursor[key], next[key])) {
                                next[key] = cursor[key];
                                isChanged = true;
                            }
                        });
                        if(isChanged) {
                            return next;
                        }
                        return prev;
                    });
                }
            } catch(err) {
                if(!isCanceled) {
                    console.error(err);
                    setError('Ошибка при загрузке сообщений');
                }
            } finally {
                if(!isCanceled) {
                    setIsLoading(false);
                }
            }

        })();
        return () => {
            isCanceled = true;
        };

    }, [chatId, user?.id]);
    useEffect(() => {
        setTypingUser(null);
        lastTypingSent.current = 0;

        if (typingTimeout.current !== null) {
            clearTimeout(typingTimeout.current);
            typingTimeout.current = null;
        }

        const unsubscribe = subscribe((event) => {
            if (event.chat_id !== chatId) return;

            if (event.type === "NEW_MESSAGE") {
                const msg = event.payload as Message;

                setMessages((prev) =>
                    prev.some((m) => m.id === msg.id)
                        ? prev
                        : [msg, ...prev]
                );

                setTypingUser(null);
                return;
            }
            if (event.type === "MESSAGE_CHANGED") {
                const changed = event.payload as Message;
                setMessages(prev => changed.is_deleted
                    ? prev.filter(m => m.id !== changed.id)
                    : prev.map(m => m.id === changed.id ? changed : m));
                if (changed.is_deleted) {
                    setDeleteTarget(prev => prev?.id === changed.id ? null : prev);
                    setReplyTo(prev => prev?.id === changed.id ? null : prev);
                    setEditing(prev => prev?.id === changed.id ? null : prev);
                }
                return;
            }
            if (event.type === "MESSAGE_READ") {
                const payload = event.payload as MessageReadPayload;

                setReadCursors((prev) => {
                    const currentCursor = prev[event.sender_id];

                    if (
                        currentCursor &&
                        payload.message_id <= currentCursor
                    ) {
                        return prev;
                    }

                    return {
                        ...prev,
                        [event.sender_id]: payload.message_id,
                    };
                });

                return;
            }
            (async () => {
                if (event.type === "USER_TYPING") {
                const user = await getUserById(event.sender_id);
                setTypingUser(user.name);

                if (typingTimeout.current !== null) {
                    clearTimeout(typingTimeout.current);
                }

                typingTimeout.current = window.setTimeout(() => {
                    setTypingUser(null);
                    typingTimeout.current = null;
                }, 3000);
            }
            })();
        });

        return () => {
            unsubscribe();

            if (typingTimeout.current !== null) {
                clearTimeout(typingTimeout.current);
                typingTimeout.current = null;
            }
        };
    }, [chatId, subscribe]);
    async function processReadQueue(chatId: string) {
        const queue = getReadQueue(chatId);

        if (queue.isProcessing || queue.pendingRead === null) {
            return;
        }

        if (queue.pendingRead === queue.processingRead) {
            queue.pendingRead = null;
            return;
        }

        queue.isProcessing = true;

        let messageId = queue.pendingRead;

        if (queue.processingRead) {
            messageId = queue.processingRead;
        } else {
            queue.processingRead = messageId;
            queue.pendingRead = null;
        }

        let succeeded = false;

        try {
            await markMessagesAsRead(chatId, messageId);

            onMessageRead(messageId, chatId);
            queue.lastMarkedRead = messageId;
            queue.processingRead = null;
            succeeded = true;

        } catch (err) {
            console.error(err);
            setError('Ошибка при прочтении сообщения');

        } finally {
            queue.isProcessing = false;

            if (succeeded && queue.pendingRead !== null) {
                await processReadQueue(chatId);
            }
        }
    }
    useEffect(() => {
        if (
            !chatId ||
            messagesChatId !== chatId ||
            isLoading ||
            isLocatingInitialRead ||
            ordered.length === 0
        ) return;

        const newestVisible = [...ordered]
            .reverse()
            .find((message) => visibleMessages.has(message.id));

        if (!newestVisible) return;

        const queue = getReadQueue(chatId);
        const currentCursor = queue.pendingRead ?? queue.lastMarkedRead;

        if (
            currentCursor &&
            !isNewerMessage(newestVisible.id, currentCursor)
        ) {
            return;
        }
        console.log("READ CURSOR:", newestVisible.id);
        console.log("VISIBLE COUNT:", visibleMessages.size);
        queue.pendingRead = newestVisible.id;
        processReadQueue(chatId);
    }, [chatId, isLoading, messages, visibleMessages, messagesChatId]);


    function handleTyping(value: string) {
        setContent(value);

        if (!chatId || !value.trim()) return;

        const now = Date.now();

        if (now - lastTypingSent.current < 2000) {
            return;
        }

        lastTypingSent.current = now;

        send({
            type: "USER_TYPING",
            chat_id: chatId,
            payload: {},
        });
    }
    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!chatId) return;
        setSendError(null);
        setIsSubmitting(true);

        try {
        if (editing) {
            const updated = await editMessage(chatId, editing.id, content);
            setMessages(prev => prev.map(m => m.id === updated.id ? updated : m));
            setEditing(null);
            setContent("");
            onMessageChanged();
            return;
        }
        const newMsg = await sendMessage(content, chatId, replyTo?.id);
        setReplyTo(null);
        setMessages((prev) => [newMsg, ...prev]);
        setInitialReadMessageId(newMsg.id);
        onMessageSent(newMsg);
        setContent('');
        lastTypingSent.current = 0;
        } catch {
            setSendError('Что-то пошло не так, попробуй ещё раз');
        } finally {
        setIsSubmitting(false);
        }
    }
    async function  loadMoreMessages() {
        if (!chatId || messages.length === 0 || isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        try {
            const oldestMessage = ordered[0];
            const olderMessages = await getMessages(chatId, limit, oldestMessage.id);
            if(olderMessages.length == 0) {
                setHasMore(false);
                return;
            }
            if(messagesChatId && messagesChatId === chatId) setMessages((prev) => [...prev, ...olderMessages]);

        } catch (err) {
            console.error(err);
            setError('Ошибка при загрузке сообщений');
        } finally {
            setIsLoadingMore(false);
        }

    }
    function handleScroll() {
        const viewport = messagesContainerRef.current;
        if (viewport) nearBottom.current = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 80;
        setMenuPosition(null);

        const container = messagesContainerRef.current;
        if (!container || isLocatingInitialRead) return;

        if (container.scrollTop <= 300) {
            loadMoreMessages();
        }
    }
    const handleMessageVisible = useCallback(
        (messageId: string, isVisible: boolean) => {
            setVisibleMessages((prev) => {
                const next = new Set(prev);

                if (isVisible) {
                    next.add(messageId);
                } else {
                    next.delete(messageId);
                }

                return next;
            });
        },
        []
    );
    function handleOpenMenu(messageId: string, x: number, y: number) {
        setMenuPosition({ messageId, x, y });
    }

    useEffect(() => {
        if(messagesChatId !== chatId || isLoading || isInitialPositioned || isLoadingMore) return;
        if (initialReadMessageId === null) {
            const container = messagesContainerRef.current;
            if (container) {
                container.scrollTop = container.scrollHeight;
            }
            setIsInitialPositioned(true);
            setIsLocatingInitialRead(false);
            return;
        }
        const initialMessage = messages.find((m) => m.id === initialReadMessageId)
        if(initialMessage) {
            const container = messagesContainerRef.current;
            const element = container?.querySelector(
                `[data-message-id="${initialReadMessageId}"]`
            );
            if(element && container) {
                const containerRect = container.getBoundingClientRect();
                const elementRect = element.getBoundingClientRect();

                container.scrollTop += elementRect.top - containerRect.top;
                setIsInitialPositioned(true);
                setIsLocatingInitialRead(false);
            }
        } else {
            if(!hasMore) {
                const container = messagesContainerRef.current;
                if (container) {
                    container.scrollTop = container.scrollHeight;
                }
                setIsInitialPositioned(true);
                setIsLocatingInitialRead(false);
                return;
            }
            setIsLocatingInitialRead(true);
            loadMoreMessages();
        }
    }, [messages, initialReadMessageId, isLoading, messagesChatId, chatId, isInitialPositioned, isLoadingMore, hasMore])

    async function confirmDeleteMessage() {
        if (!deleteTarget || deletePending) return;
        setDeletePending(true);
        setDeleteError("");
        try {
            await deleteMessage(deleteTarget.chat_id, deleteTarget.id);
            setMessages(prev => prev.filter(m => m.id !== deleteTarget.id));
            setReplyTo(prev => prev?.id === deleteTarget.id ? null : prev);
            if (editing?.id === deleteTarget.id) { setEditing(null); setContent(""); }
            setDeleteTarget(null);
            onMessageChanged();
        } catch { setDeleteError("Не удалось удалить сообщение. Попробуйте ещё раз."); }
        finally { setDeletePending(false); }
    }

    const latestId = messages[0]?.id;
    useLayoutEffect(() => {
        const viewport = messagesContainerRef.current;
        if (viewport && isInitialPositioned && nearBottom.current) viewport.scrollTop = viewport.scrollHeight;
    }, [latestId, isInitialPositioned]);

    const currentChat = chats.find(chat => chat.chat_id === chatId);
    const chatTitle = currentChat?.chat_type === "direct"
        ? usersById[currentChat.other_user_id ?? ""]?.name ?? "Личный чат"
        : currentChat?.chat_title ?? "Чат";

    return (
        <div className="chat-pane" style={{ display: "flex", flexDirection: "column", height: "100vh" }}>

            <header className="conversation-header">
                <Link className="back-link" to="/chats" aria-label="К списку чатов">←</Link>
                <span className="header-avatar">{chatTitle.slice(0, 1).toUpperCase()}</span>
                <div><strong>{chatTitle}</strong><small>{currentChat?.chat_type === "group" ? "Групповой чат" : "Личный чат"}</small></div>
            </header>
            <div className="message-viewport" ref={messagesContainerRef} onScroll={handleScroll}>
              <div className="message-stream">
                {isLoading && <p>Загрузка...</p>}
                {error && <p>{error}</p>}
                {ordered.map((m, index) => {
                    const readers = Object.entries(readCursors)
                        .filter(([userId, cursor]) =>
                            userId !== user?.id &&
                            (cursor === m.id || isNewerMessage(cursor, m.id))
                        )
                        .map(([userId]) => usersById[userId])
                        .filter((reader) => reader !== undefined);

                    const date = new Date(m.created_at);
                    const showDate = index === 0 || new Date(ordered[index - 1].created_at).toDateString() !== date.toDateString();
                    return (
                        <Fragment key={m.id}>
                        {showDate && <div className="date-separator"><time dateTime={m.created_at}>{formatChatDate(date)}</time></div>}
                        <MessageBubble
                            message={m}
                            isOwn={m.sender_id === user?.id}
                            readers={readers}
                            isGroup={currentChat?.chat_type !== "direct"}
                            onVisible={handleMessageVisible}
                            rootRef={messagesContainerRef}
                            replyText={m.reply_to_id ? messages.find(item => item.id === m.reply_to_id)?.content ?? "Сообщение недоступно" : null}
                            senderName={usersById[m.sender_id]?.name ?? "Неизвестный пользователь"}
                            onOpenMenu={handleOpenMenu}
                        />
                        </Fragment>
                    );
                })}
              </div>
            </div>
            {typingUser && (
                <p className="typing-indicator">
                    {typingUser} печатает...
                </p>
            )}
            {menuPosition && (() => {
                const message = messages.find(
                    (m) => m.id === menuPosition.messageId
                );

                if (!message) return null;

                const readers = Object.entries(readCursors)
                    .filter(([userId, cursor]) =>
                        userId !== user?.id &&
                        (cursor === message.id || isNewerMessage(cursor, message.id))
                    )
                    .map(([userId]) => usersById[userId])
                    .filter((reader): reader is User => reader !== undefined);

                return (
                    <MessageContextMenu
                        message={message}
                        isOwn={message.sender_id === user?.id}
                        readers={readers}
                        position={menuPosition}
                        onClose={() => setMenuPosition(null)}
                        onReply={() => { setEditing(null); setReplyTo(message); setMenuPosition(null); }}
                        onEdit={() => { setReplyTo(null); setEditing(message); setContent(message.content); setMenuPosition(null); }}
                        onDelete={() => {
                            setMenuPosition(null);
                            setDeleteError("");
                            setDeleteTarget(message);
                        }}
                    />
                );
            })()}
            {deleteTarget && <DeleteMessageDialog pending={deletePending} error={deleteError}
                onClose={() => setDeleteTarget(null)} onConfirm={confirmDeleteMessage} />}
            <form className="message-form" onSubmit={handleSubmit}>
                {(replyTo || editing) && <div className="compose-preview">
                    <span>{editing ? "Редактирование" : "Ответ"} · {(editing ?? replyTo)?.content}</span>
                    <button type="button" onClick={() => { setReplyTo(null); setEditing(null); if (editing) setContent(""); }}>Отмена</button>
                </div>}
                <div>
                <label htmlFor="message-form-text">Введите сообщение...</label>
                <input id="message-form-text" type="text" placeholder="Напишите сообщение..." value={content}
                        onChange={(e) => handleTyping(e.target.value)} required />
                </div>

                {sendError && <p className="send-error" role="alert">{sendError}</p>}

                <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Сохранение...' : editing ? 'Сохранить' : 'Отправить'}
                </button>
            </form>
        </div>
    );
}
function formatChatDate(date: Date): string {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return "Сегодня";
    if (date.toDateString() === yesterday.toDateString()) return "Вчера";
    return date.toLocaleDateString("ru-RU", {
        day: "numeric", month: "long", ...(date.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {})
    });
}
