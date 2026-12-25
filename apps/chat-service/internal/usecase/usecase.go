package usecase

import (
	"chat-service/internal/entity"
	"context"
	"messenger/pkg/pubsub"
	"time"

	"github.com/google/uuid"
)

type ChatRepository interface {
	RestoreChat(ctx context.Context, chatID, userID uuid.UUID) error
	ChangeMessage(ctx context.Context, chatID, messageID, userID uuid.UUID, content *string) (*entity.Message, error)
	ClearHistory(ctx context.Context, chatID, userID uuid.UUID) error
	DeleteChatForUser(ctx context.Context, chatID, userID uuid.UUID) error
	GetVisibleMessages(ctx context.Context, chatID, userID uuid.UUID, before *uuid.UUID, limit int) ([]entity.Message, error)
	SaveMessage(ctx context.Context, msg *entity.Message) error
	GetChatMemberIDs(ctx context.Context, chatID uuid.UUID) ([]uuid.UUID, error)
	GetMessagesPaginated(ctx context.Context, chatID uuid.UUID, lastSeenID *uuid.UUID, limit int) ([]entity.Message, error)
	CreateChat(ctx context.Context, title *string, chatType string, userIDs []uuid.UUID) (uuid.UUID, error)
	JoinToChat(ctx context.Context, chatID uuid.UUID, userID uuid.UUID) error
	GetLastReadMessage(ctx context.Context, userID, chatID uuid.UUID) (*uuid.UUID, error)
	UpdateLastReadMessage(ctx context.Context, chatID, userID, messageID uuid.UUID) error
	GetUsersChats(ctx context.Context, userID uuid.UUID) ([]entity.ChatSummary, error)
	IsDirectChatExist(ctx context.Context, userIDs []uuid.UUID) (uuid.UUID, error)
	GetChatType(ctx context.Context, chatID uuid.UUID) (string, error)
	GetChatMembers(ctx context.Context, chatID uuid.UUID, requestorID uuid.UUID) ([]entity.ChatMember, error)
	GetChatInviteInfo(ctx context.Context, chatID uuid.UUID) (*entity.ChatInviteInfo, error)
}

type RedisRepository interface {
	SaveInviteToken(ctx context.Context, inviteToken string, chatID uuid.UUID, time_duration time.Duration) error
	GetChatId(ctx context.Context, inviteToken string) (uuid.UUID, error)
	DeleteInviteToken(ctx context.Context, inviteToken string) error
}
type ChatService struct {
	redis RedisRepository
	repo  ChatRepository
	ps    *pubsub.PubSub
}

func NewChatService(repo ChatRepository, ps *pubsub.PubSub, redis RedisRepository) *ChatService {
	return &ChatService{
		redis: redis,
		repo:  repo,
		ps:    ps,
	}
}
