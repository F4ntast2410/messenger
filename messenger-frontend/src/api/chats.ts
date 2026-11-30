import { request } from "./client";
import type { ChatInviteInfo, ChatListItem, ChatMember, CreateGroupChatResponse, CreateInviteGroupChatResponse, Message } from "./types";



export function getChats(): Promise<ChatListItem[]> {
    return request<ChatListItem[]>('/chats')
}

export function getMessages(chatId: string, limit = 30, beforeId?: string): Promise<Message[]> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (beforeId) {
        params.set('before_id', beforeId);
    }
    return request<Message[]>(`/chats/${chatId}/messages?${params}`);
}

export function sendMessage(content: string, chatId: string, replyToId?: string): Promise<Message> {
  return request<Message>(`/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content, reply_to_id: replyToId }),
  });
}

export function markMessagesAsRead(
    chatId: string,
    messageId: string
): Promise<void> {
    return request<void>(`/chats/${chatId}/read`, {
        method: 'PUT',
        body: JSON.stringify({
            message_id: messageId,
        }),
    });
}

export function getChatMembers(chatId: string): Promise<ChatMember[]>{
    return request<ChatMember[]>(`/chats/${chatId}/members`);
}

export function createInviteGroupChat(title: string): Promise<CreateInviteGroupChatResponse>{
    return request<CreateInviteGroupChatResponse>(`/chats/invite`, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export function joinInviteGroupChat(token: string): Promise<void>{
    return request<void>(`/invites/${token}/join`, {
    method: 'POST',
  });
}

export function getChatInviteInfo(token: string): Promise<ChatInviteInfo>{
    return request<ChatInviteInfo>(`/invites/${token}`);
}

export function createGroupChat(title: string, userIds: string[]): Promise<CreateGroupChatResponse> {
    return request<CreateGroupChatResponse>(`/chats`, {
        method: 'POST',
        body: JSON.stringify({ title: title, user_ids: userIds, chat_type: "group" }),
    });
}