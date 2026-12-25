package pubsub

import (
	"time"

	"github.com/google/uuid"
)

type EventType string

const (
	EventChatCreated    EventType = "CHAT_CREATED"
	EventNewMessage     EventType = "NEW_MESSAGE"
	EventMessageChanged EventType = "MESSAGE_CHANGED"
	EventUserTyping     EventType = "USER_TYPING"
	EventMessageRead    EventType = "MESSAGE_READ"
)

type MessagePayload struct {
	ID        uuid.UUID  `json:"id"`
	ChatID    uuid.UUID  `json:"chat_id"`
	SenderID  uuid.UUID  `json:"sender_id"`
	Content   string     `json:"content"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt *time.Time `json:"updated_at"`
	ReplyToID *uuid.UUID `json:"reply_to_id"`
	IsDeleted bool       `json:"is_deleted"`
}

type ChatEvent struct {
	Type      EventType `json:"type"`
	ChatID    string    `json:"chat_id"`
	SenderID  string    `json:"sender_id"`
	Payload   any       `json:"payload"`
	CreatedAt time.Time `json:"created_at"`
}

type TypeEvent struct {
	Type EventType `json:"type"`
}
