package repository

import (
	"chat-service/internal/entity"
	"chat-service/internal/repository/postgres/pgmodel"
	"context"
	"database/sql"

	"github.com/google/uuid"
)

// GetVisibleMessages applies the participant's history cutoff to both pages.
func (s *PostgresStorage) GetVisibleMessages(ctx context.Context, chatID, userID uuid.UUID, before *uuid.UUID, limit int) ([]entity.Message, error) {
	var rows []pgmodel.Message
	err := s.DB.SelectContext(ctx, &rows, `SELECT m.id, m.chat_id, m.sender_id, m.content, m.created_at, m.updated_at, m.reply_to_id, m.is_deleted
        FROM messages m JOIN chat_members cm ON cm.chat_id = m.chat_id
        WHERE m.chat_id = $1 AND cm.user_id = $2 AND NOT cm.is_hidden AND NOT m.is_deleted
          AND (cm.cleared_at IS NULL OR m.created_at > cm.cleared_at)
          AND ($3::uuid IS NULL OR m.id < $3::uuid)
        ORDER BY m.id DESC LIMIT $4`, chatID, userID, before, limit)
	if err != nil {
		return nil, err
	}
	result := make([]entity.Message, len(rows))
	for i := range rows {
		result[i] = rows[i].ToEntity()
	}
	return result, nil
}

func (s *PostgresStorage) ChangeMessage(ctx context.Context, chatID, messageID, userID uuid.UUID, content *string) (*entity.Message, error) {
	var row pgmodel.Message
	query := `UPDATE messages SET content = $4, updated_at = NOW()
        WHERE chat_id = $1 AND id = $2 AND sender_id = $3 AND NOT is_deleted
        RETURNING id, chat_id, sender_id, content, created_at, updated_at, reply_to_id, is_deleted`
	var err error
	if content == nil {
		query = `UPDATE messages SET content = '', is_deleted = TRUE, updated_at = NOW()
            WHERE chat_id = $1 AND id = $2 AND sender_id = $3 AND NOT is_deleted
            RETURNING id, chat_id, sender_id, content, created_at, updated_at, reply_to_id, is_deleted`
		err = s.DB.GetContext(ctx, &row, query, chatID, messageID, userID)
	} else {
		err = s.DB.GetContext(ctx, &row, query, chatID, messageID, userID, *content)
	}
	if err != nil {
		return nil, err
	}
	msg := row.ToEntity()
	return &msg, nil
}

// Clearing history keeps the conversation and affects only this participant.
func (s *PostgresStorage) ClearHistory(ctx context.Context, chatID, userID uuid.UUID) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE chat_members SET cleared_at = NOW() WHERE chat_id = $1 AND user_id = $2`, chatID, userID)
	if err != nil {
		return err
	}
	return checkAffected(res, sql.ErrNoRows.Error())
}

// Deleting a chat hides it and clears its history for this participant.
func (s *PostgresStorage) DeleteChatForUser(ctx context.Context, chatID, userID uuid.UUID) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE chat_members SET is_hidden = TRUE, cleared_at = NOW() WHERE chat_id = $1 AND user_id = $2`, chatID, userID)
	if err != nil {
		return err
	}
	return checkAffected(res, sql.ErrNoRows.Error())
}

func (s *PostgresStorage) RestoreChat(ctx context.Context, chatID, userID uuid.UUID) error {
	_, err := s.DB.ExecContext(ctx, `UPDATE chat_members SET is_hidden = FALSE WHERE chat_id = $1 AND user_id = $2`, chatID, userID)
	return err
}
