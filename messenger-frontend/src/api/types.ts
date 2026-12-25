export interface User {
  id: string;
  name: string;
  username: string;
  email: string | null;
  created_at: string | null;
  last_read_message_id: string | null;
}

export interface ChatListItem {
  chat_id: string;
  chat_title: string | null;
  chat_type: string;
  msg_text: string | null;
  msg_sent_at: string | null;
  msg_updated_at: string | null;
  msg_sender_id: string | null;
  unread_msg_cnt: number;
  msg_id: string | null;
  last_read_message_id: string | null;
  other_user_id: string | null;
}

export interface SearchUserResult {
  id: string;
  name: string;
  username: string;
}


export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  updated_at: string | null;
  reply_to_id: string | null;
  is_deleted: boolean;
}

export type EventType = 'NEW_MESSAGE' | 'USER_TYPING' | 'MESSAGE_READ' | 'MESSAGE_CHANGED' | 'CHAT_CREATED';

export interface ChatEvent {
  type: EventType;
  chat_id: string;
  sender_id: string;
  payload: unknown;
  created_at: string;
}
export interface MessageReadPayload {
  message_id: string;
}

export interface ChatMember {
  user_id: string;
  last_read_message_id: string | null;
}
export interface CreateInviteGroupChatResponse {
  chat_id: string;
  invite_token: string;
}
export interface ChatInviteInfo {
  chat_id: string;
  title: string;
  members_count: number;
}
export interface CreateChatResponse {
  chat_id: string;
}

export type MessageMenuPosition = {
    messageId: string;
    x: number;
    y: number;
};