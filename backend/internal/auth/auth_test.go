package auth

import (
	"testing"
	"time"
)

func TestSignAndVerifyToken(t *testing.T) {
	secret := "test-secret"
	token, err := SignToken(secret, "user-123", "alex_wolf", "alex@wout.app", time.Hour)
	if err != nil {
		t.Fatalf("SignToken failed: %v", err)
	}

	claims, err := VerifyToken(secret, token)
	if err != nil {
		t.Fatalf("VerifyToken failed: %v", err)
	}
	if claims.UserID != "user-123" || claims.Username != "alex_wolf" || claims.Email != "alex@wout.app" {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	if _, err := VerifyToken("wrong-secret", token); err == nil {
		t.Fatal("expected error for wrong secret")
	}

	expired, err := SignToken(secret, "user-123", "alex_wolf", "alex@wout.app", -time.Minute)
	if err != nil {
		t.Fatalf("SignToken failed: %v", err)
	}
	if _, err := VerifyToken(secret, expired); err == nil {
		t.Fatal("expected error for expired token")
	}
}

func TestHashAndCheckPassword(t *testing.T) {
	hash, err := HashPassword("strong-test-pass")
	if err != nil {
		t.Fatalf("HashPassword failed: %v", err)
	}
	if !CheckPassword("strong-test-pass", hash) {
		t.Fatal("expected password to match hash")
	}
	if CheckPassword("wrong", hash) {
		t.Fatal("expected wrong password not to match hash")
	}
}
