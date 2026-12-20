package repository

import (
	"context"
	"database/sql"
)

type transactionKey struct{}

// WithTransaction makes repository calls share the offline write receipt's transaction.
func WithTransaction(ctx context.Context, tx *sql.Tx) context.Context {
	return context.WithValue(ctx, transactionKey{}, tx)
}

type executor interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
	QueryContext(context.Context, string, ...any) (*sql.Rows, error)
	QueryRowContext(context.Context, string, ...any) *sql.Row
}

func session(ctx context.Context, db *sql.DB) executor {
	if tx, ok := ctx.Value(transactionKey{}).(*sql.Tx); ok {
		return tx
	}
	return db
}

// Only the outermost scope can commit. A handler error rolls back the entire write.
type transaction struct {
	*sql.Tx
	owned bool
}

func begin(ctx context.Context, db *sql.DB) (transaction, error) {
	if tx, ok := ctx.Value(transactionKey{}).(*sql.Tx); ok {
		return transaction{tx, false}, nil
	}
	tx, err := db.BeginTx(ctx, nil)
	return transaction{tx, true}, err
}
func (t transaction) Commit() error {
	if t.owned {
		return t.Tx.Commit()
	}
	return nil
}
func (t transaction) Rollback() error {
	if t.owned {
		return t.Tx.Rollback()
	}
	return nil
}
