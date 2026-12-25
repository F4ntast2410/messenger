package repository

import (
	"context"
	"database/sql"

	"github.com/google/uuid"
)

func (s *PostgresStorage) UpdateProfile(ctx context.Context, userID uuid.UUID, name, username string) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE users SET name = $2, username = $3 WHERE id = $1`, userID, name, username)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}
