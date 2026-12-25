import { useNavigate, useParams } from "react-router-dom";
import { getChatInviteInfo, joinInviteGroupChat } from "../api/chats";
import { useEffect, useState } from "react";
import type { ChatInviteInfo } from "../api/types";
import { ApiError } from "../api/client";
import { AuthLayout } from "../components/AuthLayout";

export function InvitePage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [joining, setJoining] = useState(false);
    const [chat, setChat] = useState<ChatInviteInfo | null>(null);

    useEffect(() => {
        let cancelled = false;
        if (token) getChatInviteInfo(token).then(info => {
            if (!cancelled) setChat(info);
        }).catch(() => {
            if (!cancelled) setError("Не удалось загрузить приглашение.");
        });
        return () => { cancelled = true; };
    }, [token]);

    async function join() {
        if (!token || !chat) return;
        setJoining(true);
        setError("");
        try {
            await joinInviteGroupChat(token);
            navigate('/chats/' + chat.chat_id);
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) navigate('/chats/' + chat.chat_id);
            else setError("Не удалось вступить в чат.");
        } finally { setJoining(false); }
    }

    return <AuthLayout>
        <span className="eyebrow">ПРИГЛАШЕНИЕ</span>
        <h1>{chat?.title ?? "Групповой чат"}</h1>
        <p className="auth-description">{chat ? "Участников: " + chat.members_count : "Информация о приглашении"}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={!chat || joining} onClick={join}>
            {joining ? "Присоединяемся..." : "Присоединиться"}
        </button>
    </AuthLayout>;
}
