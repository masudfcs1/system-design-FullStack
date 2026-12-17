package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/user"
	"go-mini-setup/pkg/config"
	"go-mini-setup/pkg/errors"
	"go-mini-setup/pkg/jwt"
)

// AuthService handles authentication, tokens, and account operations.
type AuthService interface {
	Register(ctx context.Context, req RegisterRequest) (*AuthResponse, error)
	Login(ctx context.Context, req LoginRequest) (*AuthResponse, error)
	RefreshToken(ctx context.Context, refreshTokenStr string) (*AuthResponse, error)
	Logout(ctx context.Context, refreshTokenStr string) error
	GetMe(ctx context.Context, userID string) (*MeResponse, error)
	ForgotPassword(ctx context.Context, req ForgotPasswordRequest) (string, error)
	ResetPassword(ctx context.Context, req ResetPasswordRequest) error
	VerifyEmail(ctx context.Context, req VerifyEmailRequest) error
	RequestEmailVerification(ctx context.Context, userID string) (string, error)
	GoogleLogin(ctx context.Context, req GoogleAuthRequest) (*AuthResponse, error)
}

type authService struct {
	repo AuthRepository
	cfg  *config.Config
}

// NewAuthService creates a new AuthService instance with full enterprise configuration.
func NewAuthService(repo AuthRepository, cfg *config.Config) AuthService {
	return &authService{
		repo: repo,
		cfg:  cfg,
	}
}

func generateSecureToken(bytesLen int) (string, error) {
	b := make([]byte, bytesLen)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func (s *authService) issueSessionTokens(ctx context.Context, u *db.UserModel, rememberMe bool) (*AuthResponse, error) {
	if u.Status == db.UserStatusSuspended {
		return nil, errors.NewForbiddenError("your account has been suspended; contact platform support")
	}

	userRole := string(u.Role)
	if userRole == "" {
		userRole = string(db.RoleUser)
	}

	refreshTTL := s.cfg.JWTRefreshExpires
	if rememberMe {
		refreshTTL = s.cfg.JWTRefreshRememberExpires
	}

	accessToken, err := jwt.GenerateAccessToken(
		u.ID,
		u.Email,
		userRole,
		s.cfg.JWTAccessSecret,
		s.cfg.JWTIssuer,
		s.cfg.JWTAudience,
		s.cfg.JWTAccessExpires,
	)
	if err != nil {
		return nil, errors.NewInternalError("failed to generate access token")
	}

	refreshToken, expiresAt, err := jwt.GenerateRefreshToken(
		u.ID,
		s.cfg.JWTRefreshSecret,
		s.cfg.JWTIssuer,
		s.cfg.JWTAudience,
		refreshTTL,
	)
	if err != nil {
		return nil, errors.NewInternalError("failed to generate refresh token")
	}

	if _, err := s.repo.CreateRefreshToken(ctx, u.ID, refreshToken, expiresAt); err != nil {
		return nil, errors.NewInternalError("failed to persist refresh token session")
	}

	return &AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		TokenType:    "Bearer",
		ExpiresIn:    int64(s.cfg.JWTAccessExpires.Seconds()),
		User:         user.ToUserResponse(u),
	}, nil
}

func (s *authService) Register(ctx context.Context, req RegisterRequest) (*AuthResponse, error) {
	if err := req.Validate(); err != nil {
		return nil, err
	}

	existing, _ := s.repo.FindByEmail(ctx, req.Email)
	if existing != nil {
		return nil, errors.NewConflictError("an account with this email already exists")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, errors.NewInternalError("failed to secure password")
	}

	createdUser, err := s.repo.CreateUser(ctx, req.Email, string(hashedPassword), req.Name, req.Role)
	if err != nil {
		return nil, err
	}

	return s.issueSessionTokens(ctx, createdUser, false)
}

func (s *authService) Login(ctx context.Context, req LoginRequest) (*AuthResponse, error) {
	if err := req.Validate(); err != nil {
		return nil, err
	}

	foundUser, err := s.repo.FindByEmail(ctx, req.Email)
	if err != nil {
		return nil, err
	}
	if foundUser == nil {
		return nil, errors.NewUnauthorizedError("invalid email or password")
	}

	storedHash, ok := foundUser.Password()
	if !ok {
		return nil, errors.NewUnauthorizedError("invalid email or password")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(storedHash), []byte(req.Password)); err != nil {
		return nil, errors.NewUnauthorizedError("invalid email or password")
	}

	return s.issueSessionTokens(ctx, foundUser, req.RememberMe)
}

func (s *authService) RefreshToken(ctx context.Context, refreshTokenStr string) (*AuthResponse, error) {
	if refreshTokenStr == "" {
		return nil, errors.NewUnauthorizedError("refresh token is required")
	}

	claims, err := jwt.ValidateRefreshToken(refreshTokenStr, s.cfg.JWTRefreshSecret, s.cfg.JWTIssuer, s.cfg.JWTAudience)
	if err != nil {
		return nil, errors.NewUnauthorizedError("invalid or expired refresh token")
	}

	tokenRecord, err := s.repo.FindRefreshToken(ctx, refreshTokenStr)
	if err != nil || tokenRecord == nil {
		return nil, errors.NewUnauthorizedError("refresh token session has been revoked or is invalid")
	}

	if time.Now().After(time.Time(tokenRecord.ExpiresAt)) {
		_ = s.repo.DeleteRefreshToken(ctx, refreshTokenStr)
		return nil, errors.NewUnauthorizedError("refresh token session has expired")
	}

	foundUser, err := s.repo.FindByID(ctx, claims.UserID)
	if err != nil || foundUser == nil {
		return nil, errors.NewUnauthorizedError("user account no longer exists")
	}

	_ = s.repo.DeleteRefreshToken(ctx, refreshTokenStr)
	return s.issueSessionTokens(ctx, foundUser, false)
}

func (s *authService) Logout(ctx context.Context, refreshTokenStr string) error {
	if refreshTokenStr != "" {
		_ = s.repo.DeleteRefreshToken(ctx, refreshTokenStr)
	}
	return nil
}

func (s *authService) GetMe(ctx context.Context, userID string) (*MeResponse, error) {
	if userID == "" {
		return nil, errors.NewUnauthorizedError("unauthorized user context")
	}

	foundUser, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	if foundUser == nil {
		return nil, errors.NewNotFoundError("user account not found")
	}

	return &MeResponse{
		User: user.ToUserResponse(foundUser),
	}, nil
}

func (s *authService) ForgotPassword(ctx context.Context, req ForgotPasswordRequest) (string, error) {
	email := strings.TrimSpace(req.Email)
	if email == "" || !strings.Contains(email, "@") {
		return "", errors.NewBadRequestError("valid email is required")
	}

	foundUser, err := s.repo.FindByEmail(ctx, email)
	if err != nil || foundUser == nil {
		// Do not reveal account existence
		return "", nil
	}

	tok, err := generateSecureToken(24)
	if err != nil {
		return "", errors.NewInternalError("failed to generate reset token")
	}

	if err := s.repo.CreatePasswordResetToken(ctx, foundUser.ID, tok, time.Now().Add(1*time.Hour)); err != nil {
		return "", errors.NewInternalError("failed to store reset token")
	}

	// In development mode, return token preview so developers can test the reset flow directly
	if s.cfg.Env != "production" {
		return tok, nil
	}
	return "", nil
}

func (s *authService) ResetPassword(ctx context.Context, req ResetPasswordRequest) error {
	tok := strings.TrimSpace(req.Token)
	if tok == "" {
		return errors.NewBadRequestError("reset token is required")
	}
	if len(req.NewPassword) < 6 {
		return errors.NewBadRequestError("new_password must be at least 6 characters")
	}

	record, err := s.repo.FindPasswordResetToken(ctx, tok)
	if err != nil || record == nil {
		return errors.NewBadRequestError("invalid or expired password reset token")
	}
	if record.Used || time.Now().After(time.Time(record.ExpiresAt)) {
		return errors.NewBadRequestError("password reset token has already been used or expired")
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		return errors.NewInternalError("failed to hash password")
	}

	if err := s.repo.UpdatePassword(ctx, record.UserID, string(hashed)); err != nil {
		return errors.NewInternalError("failed to update password")
	}
	_ = s.repo.MarkPasswordResetUsed(ctx, record.ID)
	_ = s.repo.DeleteUserRefreshTokens(ctx, record.UserID)
	return nil
}

func (s *authService) RequestEmailVerification(ctx context.Context, userID string) (string, error) {
	u, err := s.repo.FindByID(ctx, userID)
	if err != nil || u == nil {
		return "", errors.NewNotFoundError("user not found")
	}
	if u.EmailVerified {
		return "", nil
	}
	tok, err := generateSecureToken(24)
	if err != nil {
		return "", errors.NewInternalError("failed to create verification token")
	}
	if err := s.repo.CreateEmailVerificationToken(ctx, userID, tok, time.Now().Add(24*time.Hour)); err != nil {
		return "", errors.NewInternalError("failed to store verification token")
	}
	if s.cfg.Env != "production" {
		return tok, nil
	}
	return "", nil
}

func (s *authService) VerifyEmail(ctx context.Context, req VerifyEmailRequest) error {
	tok := strings.TrimSpace(req.Token)
	if tok == "" {
		return errors.NewBadRequestError("verification token is required")
	}
	record, err := s.repo.FindEmailVerificationToken(ctx, tok)
	if err != nil || record == nil {
		return errors.NewBadRequestError("invalid verification token")
	}
	if time.Now().After(time.Time(record.ExpiresAt)) {
		return errors.NewBadRequestError("verification token expired")
	}
	if err := s.repo.MarkEmailVerified(ctx, record.UserID); err != nil {
		return errors.NewInternalError("failed to verify email")
	}
	_ = s.repo.DeleteEmailVerificationToken(ctx, record.ID)
	return nil
}

func (s *authService) GoogleLogin(ctx context.Context, req GoogleAuthRequest) (*AuthResponse, error) {
	if s.cfg.GoogleClientID == "" {
		return nil, errors.NewBadRequestError("Google OAuth is not configured on this server (GOOGLE_CLIENT_ID missing)")
	}
	idToken := strings.TrimSpace(req.IDToken)
	if idToken == "" {
		return nil, errors.NewBadRequestError("id_token is required")
	}

	client := &http.Client{Timeout: 8 * time.Second}
	resp, err := client.Get(fmt.Sprintf("https://oauth2.googleapis.com/tokeninfo?id_token=%s", url.QueryEscape(idToken)))
	if err != nil {
		return nil, errors.NewUnauthorizedError("failed to verify Google token")
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, errors.NewUnauthorizedError("invalid Google ID token")
	}

	var payload struct {
		Aud     string `json:"aud"`
		Sub     string `json:"sub"`
		Email   string `json:"email"`
		Name    string `json:"name"`
		Picture string `json:"picture"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil || payload.Email == "" {
		return nil, errors.NewUnauthorizedError("invalid Google token payload")
	}
	if payload.Aud != s.cfg.GoogleClientID {
		return nil, errors.NewUnauthorizedError("Google token audience mismatch")
	}

	existing, _ := s.repo.FindByEmail(ctx, payload.Email)
	if existing != nil {
		return s.issueSessionTokens(ctx, existing, true)
	}

	created, err := s.repo.CreateGoogleUser(ctx, payload.Email, payload.Name, payload.Sub, payload.Picture)
	if err != nil {
		return nil, errors.NewInternalError("failed to create Google account")
	}
	return s.issueSessionTokens(ctx, created, true)
}
