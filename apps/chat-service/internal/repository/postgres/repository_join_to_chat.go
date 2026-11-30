package repository

import (
	"chat-service/internal/entity"
	customErrors "chat-service/internal/errors"
	"chat-service/internal/repository/postgres/pgmodel"
	"context"
	"database/sql"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"
)

func (s *PostgresStorage) JoinToChat(ctx context.Context, chatID uuid.UUID, userID uuid.UUID) error {
	query := `
		INSERT INTO chat_members (chat_id, user_id)
		VALUES ($1, $2)
	`
	_, err := s.DB.ExecContext(ctx, query, chatID, userID)
	if err != nil {
		var pgErr *pgconn.PgError

		if errors.As(err, &pgErr) {
			if pgErr.Code == "23505" &&
				pgErr.ConstraintName == "chat_members_pkey" {
				return customErrors.ErrAlreadyMember
			}
		}

		return err
	}

	return nil
}
func (s *PostgresStorage) GetChatInviteInfo(ctx context.Context, chatID uuid.UUID) (*entity.ChatInviteInfo, error) {
	query := `
	SELECT 
		c.title,
		COUNT(cm.user_id) AS members_count
	FROM chats c
	LEFT JOIN chat_members cm ON cm.chat_id = c.id
	WHERE c.id = $1
	GROUP BY c.id, c.title;`
	var info pgmodel.ChatInviteInfo
	err := s.DB.GetContext(ctx, &info, query, chatID)
	if err != nil {
		return nil, err
	}
	return info.ToEntity(), nil
}
func (s *PostgresStorage) GetChatType(ctx context.Context, chatID uuid.UUID) (string, error) {
	query := `
		SELECT type FROM chats WHERE id = $1
	`
	var chat pgmodel.ChatType
	err := s.DB.GetContext(ctx, &chat, query, chatID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return "", customErrors.ChatNotFound
		}
		return "", err
	}
	return chat.ChatType, nil
}
