package middleware

import (
	"bytes"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"

	"github.com/google/uuid"
	"github.com/wout/backend/internal/repository"
)

// OfflineWrite runs after authentication. Concurrent retries wait for the same
// unique receipt, which commits atomically with the changes made by the handler.
func OfflineWrite(db *sql.DB, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		key := r.Header.Get("Idempotency-Key")
		if key == "" || r.Method == http.MethodGet {
			next(w, r)
			return
		}
		claims, ok := ClaimsFromContext(r.Context())
		if !ok || uuid.Validate(key) != nil {
			http.Error(w, "invalid operation", 400)
			return
		}
		body, err := io.ReadAll(r.Body)
		if err != nil {
			http.Error(w, "invalid body", 400)
			return
		}
		r.Body = io.NopCloser(bytes.NewReader(body))
		digest := sha256.Sum256(append([]byte(r.Method+" "+r.URL.RequestURI()+"\n"), body...))
		ctx := r.Context()
		fail := func() { http.Error(w, "could not save offline write", 500) }
		tx, err := db.BeginTx(ctx, nil)
		if err != nil {
			fail()
			return
		}
		defer tx.Rollback()
		result, err := tx.ExecContext(ctx, `INSERT INTO offline_writes(user_id,operation_id,request_hash)
 VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, claims.UserID, key, digest[:])
		if err != nil {
			fail()
			return
		}
		count, err := result.RowsAffected()
		if err != nil {
			fail()
			return
		}
		if count == 0 {
			var hash []byte
			var id string
			if err := tx.QueryRowContext(ctx, `SELECT request_hash,resource_id FROM offline_writes WHERE user_id=$1 AND operation_id=$2`, claims.UserID, key).Scan(&hash, &id); err != nil {
				fail()
				return
			}
			if !bytes.Equal(hash, digest[:]) {
				http.Error(w, "operation already used", 409)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]string{"id": id})
			return
		}
		buf := httptest.NewRecorder()
		next(buf, r.WithContext(repository.WithTransaction(ctx, tx)))
		if buf.Code >= 200 && buf.Code < 300 {
			var item struct {
				ID string `json:"id"`
			}
			_ = json.Unmarshal(buf.Body.Bytes(), &item)
			if item.ID != "" {
				if _, err = tx.ExecContext(ctx, `UPDATE offline_writes SET resource_id=$3 WHERE user_id=$1 AND operation_id=$2`, claims.UserID, key, item.ID); err != nil {
					fail()
					return
				}
			}
			if tx.Commit() != nil {
				fail()
				return
			}
		}
		for k, v := range buf.Header() {
			w.Header()[k] = v
		}
		w.WriteHeader(buf.Code)
		_, _ = w.Write(buf.Body.Bytes())
	}
}
