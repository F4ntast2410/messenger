import { useNavigate, useParams } from "react-router-dom";
import { getChatInviteInfo, joinInviteGroupChat } from "../api/chats";
import { useEffect, useState } from "react";
import type { ChatInviteInfo } from "../api/types";
import { ApiError } from "../api/client";


export function InvitePage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [ error, setError ] = useState<string | null>(null);
    const [ isInviteLoading, setIsInviteLoading ] = useState(false);
    const [ isInfoLoading, setIsInfoLoading ] = useState(false);
    const [ chat, setChat ] = useState<ChatInviteInfo | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function loadInviteInfo() {
            if (!token) return;

            setIsInfoLoading(true);
            setError(null);
            setChat(null);

            try {
                const response = await getChatInviteInfo(token);
                if (!cancelled) setChat(response);
            } catch (err){
                if (!cancelled) {
                    if(err instanceof ApiError && err.status === 400) {
                        setError("Cсылка некорректна");
                    } else {
                        setError("Ошибка при получении информации о чате");
                    }
                }
            } finally {
                if (!cancelled) setIsInfoLoading(false);
            }
        }

        loadInviteInfo();

        return () => {
            cancelled = true;
        };
    }, [token]);

    async function handleJoinToGroup() {
        setError(null);
        if(!token || !chat || isInviteLoading || isInfoLoading) return;
        setIsInviteLoading(true);
        try {
            await joinInviteGroupChat(token);
            navigate(`/chats/${chat?.chat_id}`);
        } catch (err) {
            if(err instanceof ApiError && err.status === 409) {
                navigate(`/chats/${chat?.chat_id}`);
            } else {
                setError("Ошибка при присоединении к чату по ссылке-приглашению");
            }
        } finally {
            setIsInviteLoading(false);
        }
    }
    return (
        <div>
            {chat && `Название: ${chat.title}`}
            {chat && `Число участников: ${chat.members_count}`}
            <button
                style={{ width: "100%" }}
                onClick={handleJoinToGroup}
                disabled={!chat || isInfoLoading || isInviteLoading}
            >
                Присоединиться
            </button>
            {error && <p style={{ color: 'red' }}>{error}</p>}

        </div>
    );
}