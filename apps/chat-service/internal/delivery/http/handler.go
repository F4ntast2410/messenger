package handler

import (
	"chat-service/internal/entity"
	"context"
	"log/slog"

	"github.com/google/uuid"
)

type ChatService interface {
	GetVisibleMessages(ctx context.Context, chatID, userID uuid.UUID, before *uuid.UUID, limit int) ([]entity.Message, error)
	ChangeMessage(ctx context.Context, chatID, messageID, userID uuid.UUID, content *string) (*entity.Message, error)
	ClearHistory(ctx context.Context, chatID, userID uuid.UUID) error
	DeleteChatForUser(ctx context.Context, chatID, userID uuid.UUID) error
	JoinToChat(ctx context.Context, inviteToken string, userID uuid.UUID) error
	CreateChat(ctx context.Context, chatType string, title *string, userID uuid.UUID, userIDs []uuid.UUID) (uuid.UUID, error)
	SendMessage(ctx context.Context, chatID, senderID uuid.UUID, replyID *uuid.UUID, content string) (*entity.Message, error)
	GetMessagesPaginated(ctx context.Context, chatID uuid.UUID, lastSeenID *uuid.UUID, limit int) ([]entity.Message, error)
	UpdateLastReadMessage(ctx context.Context, chatID, userID, messageID uuid.UUID) error
	GetUsersChats(ctx context.Context, userID uuid.UUID) ([]entity.ChatSummary, error)
	CheckChatType(ctx context.Context, chatID uuid.UUID) error
	GetChatMembers(ctx context.Context, chatID uuid.UUID, requestorID uuid.UUID) ([]entity.ChatMember, error)
	CreateInvite(ctx context.Context, creatorID uuid.UUID, title *string) (uuid.UUID, string, error)
	GetChatInviteInfo(ctx context.Context, inviteToken string) (*entity.ChatInviteInfo, error)
}

type Handler struct {
	ChatService ChatService
	Logger      *slog.Logger
}

func NewHandler(chatService ChatService, logger *slog.Logger) *Handler {
	return &Handler{ChatService: chatService, Logger: logger}
}
