package repository

import (
	"chat-service/internal/entity"
	customErrors "chat-service/internal/errors"
	"context"
)

func (s *PostgresStorage) SaveMessage(ctx context.Context, msg *entity.Message) error {
	tx, err := s.DB.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	query := `
		INSERT INTO messages (id, chat_id, sender_id, content, created_at, reply_to_id)
		VALUES ($1, $2, $3, $4, $5, $6)
	`

	if _, err := tx.ExecContext(ctx, query, msg.ID, msg.ChatID, msg.SenderID, msg.Content, msg.CreatedAt, msg.ReplyToID); err != nil {
		return err
	}
	query = `
		UPDATE chat_members cm
		SET last_read_message_id = $1
		WHERE cm.user_id = $2
  		AND cm.chat_id = $3
	`
	result, err := tx.ExecContext(ctx, query, msg.ID, msg.SenderID, msg.ChatID)
	if err != nil {
		return err
	}
	if checkAffected(result, "") != nil {
		return customErrors.NotAffected
	}
	// A new message brings a hidden conversation back into the list.
	if _, err := tx.ExecContext(ctx, `UPDATE chat_members SET is_hidden = FALSE WHERE chat_id = $1 AND is_hidden`, msg.ChatID); err != nil {
		return err
	}
	return tx.Commit()
}
