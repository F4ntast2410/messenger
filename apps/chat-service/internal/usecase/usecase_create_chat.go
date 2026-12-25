package usecase

import (
	customErrors "chat-service/internal/errors"
	"context"
	"crypto/rand"
	"encoding/base64"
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
			return chatID, nil
		}
		return s.repo.CreateChat(ctx, nil, chatType, userIDs)
	case chatType == "group":
		return s.repo.CreateChat(ctx, title, chatType, userIDs)
	default:
		return uuid.Nil, customErrors.IncorrectChatType
	}
}

func (s *ChatService) CreateInvite(ctx context.Context, creatorID uuid.UUID, title *string) (uuid.UUID, string, error) {
	chatID, err := s.repo.CreateChat(ctx, title, "group", []uuid.UUID{creatorID})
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
