package usecase

import (
	customErrors "chat-service/internal/errors"
	"context"
	"crypto/rand"
	"encoding/base64"
	"log/slog"
	"messenger/pkg/pubsub"
	"time"

	"github.com/google/uuid"
)

func generateInviteToken() (string, error) {
	token := make([]byte, 32)

	if _, err := rand.Read(token); err != nil {
		return "", err
	}

	return base64.RawURLEncoding.EncodeToString(token), nil
}

func (s *ChatService) CreateChat(ctx context.Context, chatType string, title *string, userID uuid.UUID, userIDs []uuid.UUID) (uuid.UUID, error) {
	userIDs = append(userIDs, userID)
	switch {
	case chatType == "direct" && len(userIDs) == 2:
		chatID, err := s.repo.IsDirectChatExist(ctx, userIDs)
		if err != nil {
			return uuid.Nil, err
		}
		if chatID != uuid.Nil {
			if err := s.repo.RestoreChat(ctx, chatID, userID); err != nil {
				return uuid.Nil, err
			}
			s.notifyChatAvailable(ctx, chatID, userID, []uuid.UUID{userID})
			return chatID, nil
		}
		return s.createChatAndNotify(ctx, nil, chatType, userID, userIDs)
	case chatType == "group":
		return s.createChatAndNotify(ctx, title, chatType, userID, userIDs)
	default:
		return uuid.Nil, customErrors.IncorrectChatType
	}
}

func (s *ChatService) CreateInvite(ctx context.Context, creatorID uuid.UUID, title *string) (uuid.UUID, string, error) {
	chatID, err := s.createChatAndNotify(ctx, title, "group", creatorID, []uuid.UUID{creatorID})
	if err != nil {
		return uuid.Nil, "", err
	}
	inviteToken, err := generateInviteToken()
	if err != nil {
		return uuid.Nil, "", err
	}
	err = s.redis.SaveInviteToken(ctx, inviteToken, chatID, 10*time.Minute)
	if err != nil {
		return uuid.Nil, "", err
	}
	return chatID, inviteToken, nil
}

// createChatAndNotify publishes only after the chat has been persisted.
func (s *ChatService) createChatAndNotify(ctx context.Context, title *string, chatType string, creator uuid.UUID, members []uuid.UUID) (uuid.UUID, error) {
	id, err := s.repo.CreateChat(ctx, title, chatType, members)
	if err != nil {
		return uuid.Nil, err
	}
	s.notifyChatAvailable(ctx, id, creator, members)
	return id, nil
}

func (s *ChatService) notifyChatAvailable(ctx context.Context, chatID, creator uuid.UUID, members []uuid.UUID) {
	if s.ps == nil {
		return
	}
	event := pubsub.ChatEvent{
		Type: pubsub.EventChatCreated, ChatID: chatID.String(), SenderID: creator.String(),
		Payload: map[string]string{"chat_id": chatID.String()}, CreatedAt: time.Now(),
	}
	sent := make(map[uuid.UUID]bool)
	for _, member := range members {
		if sent[member] {
			continue
		}
		sent[member] = true
		if err := s.ps.Publish(ctx, "user:"+member.String(), event); err != nil {
			slog.Warn("failed to publish chat event", "chat_id", chatID, "user_id", member, "error", err)
		}
	}
}
