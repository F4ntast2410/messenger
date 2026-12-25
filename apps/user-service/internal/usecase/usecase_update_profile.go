package usecase

import (
	"context"
	"errors"
	"strings"
	"user-service/internal/entity"

	"github.com/google/uuid"
)

func (uc *UsecaseImpl) UpdateProfile(ctx context.Context, userID uuid.UUID, name, username string) (*entity.User, error) {
	name, username = strings.TrimSpace(name), strings.TrimSpace(username)
	if name == "" || username == "" {
		return nil, errors.New("empty profile fields")
	}
	if err := uc.UserRepo.UpdateProfile(ctx, userID, name, username); err != nil {
		return nil, err
	}
	return uc.UserRepo.GetUserByID(ctx, userID)
}
