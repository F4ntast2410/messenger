import type { SearchUserResult } from "../api/types";

export function UserCard({ user, onClick }: { user: SearchUserResult; onClick: (user: SearchUserResult) => void }) {
    return <button className="user-card" onClick={() => onClick(user)}>
        <span className="chat-avatar tone-1">{user.name.slice(0, 1).toUpperCase()}</span>
        <span><strong>{user.name}</strong><small>@{user.username}</small></span>
    </button>;
}
