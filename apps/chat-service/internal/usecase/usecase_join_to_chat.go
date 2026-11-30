package usecase

import (
	"chat-service/internal/entity"
	customErrors "chat-service/internal/errors"
	"context"

	"github.com/google/uuid"
)

func (s *ChatService) JoinToChat(ctx context.Context, inviteToken string, userID uuid.UUID) error {
	chatID, err := s.redis.GetChatId(ctx, inviteToken)
	if err != nil {
		return err
	}
	return s.repo.JoinToChat(ctx, chatID, userID)

}
func (s *ChatService) GetChatInviteInfo(ctx context.Context, inviteToken string) (*entity.ChatInviteInfo, error) {
	chatID, err := s.redis.GetChatId(ctx, inviteToken)
	if err != nil {
		return nil, err
	}
	info, err := s.repo.GetChatInviteInfo(ctx, chatID)
	if err != nil {
		return nil, err
	}
	info.ChatID = chatID
	return info, nil
}
func (s *ChatService) CheckChatType(ctx context.Context, chatID uuid.UUID) error {
	chatType, err := s.repo.GetChatType(ctx, chatID)
	if err != nil {
		return err
	}
	if chatType != "group" {
		return customErrors.CannotJoinDirectChat
	}
	return nil
}
