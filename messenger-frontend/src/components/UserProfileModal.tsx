import type { SearchUserResult } from "../api/types";

interface UserProfileModalProps {
    user: SearchUserResult;
    onClose: () => void;
    onSendMessage: () => void;
}

export function UserProfileModal({
    user,
    onClose,
    onSendMessage
}: UserProfileModalProps) {
    return (
        <div style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000
        }}>
            <div style={{
                backgroundColor: "#fff",
                color: "#000",
                padding: 24,
                borderRadius: 12,
                minWidth: 250
            }}>
                <button onClick={onClose}>Закрыть</button>

                <h2>{user.name}</h2>
                <p>@{user.username}</p>

                <button onClick={onSendMessage}>
                    Написать сообщение
                </button>
            </div>
        </div>
    );
}