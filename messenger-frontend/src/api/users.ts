import { request } from "./client";
import type { SearchUserResult, User } from "./types";

export function getUserById(userId: string): Promise<User> {
  return request<User>(`/users/${userId}`)
}

export function getUsersByIDs(userIDs: string[]): Promise<User[]> {
  return request<User[]>('/users/batch', {
    method: 'POST',
    body: JSON.stringify({ user_ids: userIDs }),
  });
}
export function searchUsers(
    query: string,
    limit: number = 10,
    cursor?: string
): Promise<SearchUserResult[]> {
    const params = new URLSearchParams({
        query,
        limit: String(limit),
    });

    if (cursor) {
        params.set("cursor", cursor);
    }

    return request<SearchUserResult[]>(
        `/users/search?${params.toString()}`
    );
}
export function updateProfile(name: string, username: string): Promise<User> {
    return request<User>('/users/me', { method: 'PUT', body: JSON.stringify({ name, username }) });
}
