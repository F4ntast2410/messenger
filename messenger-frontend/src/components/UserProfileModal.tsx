import type { SearchUserResult } from "../api/types";

interface Props {
    user: SearchUserResult;
    onClose: () => void;
    onSendMessage: () => void;
}

export function UserProfileModal({ user, onClose, onSendMessage }: Props) {
    return <div className="modal-backdrop" onClick={onClose}>
        <section className="profile-form user-profile" role="dialog" aria-modal="true" aria-label="Профиль пользователя"
            onClick={e => e.stopPropagation()}>
            <span className="chat-avatar tone-1">{user.name.slice(0, 1).toUpperCase()}</span>
            <h2>{user.name}</h2><p>@{user.username}</p>
            <button className="primary-button" onClick={onSendMessage}>Написать сообщение</button>
            <button onClick={onClose}>Закрыть</button>
        </section>
    </div>;
}
