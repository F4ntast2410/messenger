import type { SearchUserResult } from "../api/types";

interface UserCardProps {
    user: SearchUserResult;
    onClick: (user: SearchUserResult) => void;
}

export function UserCard({ user, onClick }: UserCardProps) {
    return (
        <div
            onClick={() => onClick(user)}
            style={{
                padding: 12,
                cursor: "pointer",
                borderBottom: "1px solid #ccc"
            }}
        >
            <strong>{user.name}</strong>
            <div>@{user.username}</div>
        </div>
    );
}