package usecase

import (
	"chat-service/internal/entity"
	"context"
	"errors"
	"log/slog"
	"messenger/pkg/pubsub"
	"time"

	"github.com/google/uuid"
)

func (s *ChatService) GetVisibleMessages(ctx context.Context, chatID, userID uuid.UUID, before *uuid.UUID, limit int) ([]entity.Message, error) {
	if limit < 1 {
		return nil, errors.New("invalid limit")
	}
	if limit > 100 {
		limit = 100
	}
	return s.repo.GetVisibleMessages(ctx, chatID, userID, before, limit)
}

func (s *ChatService) ChangeMessage(ctx context.Context, chatID, messageID, userID uuid.UUID, content *string) (*entity.Message, error) {
	if content != nil && len(*content) == 0 {
		return nil, errors.New("empty message")
	}
	msg, err := s.repo.ChangeMessage(ctx, chatID, messageID, userID, content)
	if err != nil {
		return nil, err
	}
	event := pubsub.ChatEvent{
		Type: pubsub.EventMessageChanged, ChatID: chatID.String(), SenderID: userID.String(),
		Payload: ToPayload(msg), CreatedAt: time.Now(),
	}
	if err := s.ps.Publish(ctx, "chat:"+chatID.String(), event); err != nil {
		slog.Error("failed to publish message change", "error", err)
	}
	return msg, nil
}

func (s *ChatService) ClearHistory(ctx context.Context, chatID, userID uuid.UUID) error {
	return s.repo.ClearHistory(ctx, chatID, userID)
}

func (s *ChatService) DeleteChatForUser(ctx context.Context, chatID, userID uuid.UUID) error {
	return s.repo.DeleteChatForUser(ctx, chatID, userID)
}
