package cache

import (
	customErrors "chat-service/internal/errors"
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

func (c RedisRepository) GetChatId(ctx context.Context, inviteToken string) (uuid.UUID, error) {
	result, err := c.Client.Get(ctx, fmt.Sprintf("invite:invite_token:%s", inviteToken)).Result()
	if err != nil {
		if err == redis.Nil {
			return uuid.Nil, customErrors.IncorrectInviteToken
		}
		return uuid.Nil, err
	}
	chatID, err := uuid.Parse(result)
	if err != nil {
		return uuid.Nil, err
	}
	return chatID, err
}
func (c RedisRepository) SaveInviteToken(ctx context.Context, inviteToken string, chatID uuid.UUID, time_duration time.Duration) error {
	err := c.Client.Set(ctx, fmt.Sprintf("invite:invite_token:%s", inviteToken), chatID.String(), time_duration).Err()
	if err != nil {
		return err
	}
	return nil
}
func (c RedisRepository) DeleteInviteToken(ctx context.Context, inviteToken string) error {
	err := c.Client.Del(ctx, fmt.Sprintf("invite:invite_token:%s", inviteToken)).Err()
	if err != nil {
		return err
	}
	return nil
}
