package auth

import (
	"context"
	"fmt"
	"strings"
	"time"

	"go-mini-setup/internal/database/db"
)

// AuthRepository defines database queries needed for authentication and tokens.
type AuthRepository interface {
	FindByEmail(ctx context.Context, email string) (*db.UserModel, error)
	FindByID(ctx context.Context, id string) (*db.UserModel, error)
	CreateUser(ctx context.Context, email, password string, name, role *string) (*db.UserModel, error)
	CreateGoogleUser(ctx context.Context, email, name, googleID, avatarURL string) (*db.UserModel, error)
	UpdatePassword(ctx context.Context, userID, hashedPassword string) error
	MarkEmailVerified(ctx context.Context, userID string) error
	CreateRefreshToken(ctx context.Context, userID, token string, expiresAt time.Time) (*db.RefreshTokenModel, error)
	FindRefreshToken(ctx context.Context, token string) (*db.RefreshTokenModel, error)
	DeleteRefreshToken(ctx context.Context, token string) error
	DeleteUserRefreshTokens(ctx context.Context, userID string) error
	CreatePasswordResetToken(ctx context.Context, userID, token string, expiresAt time.Time) error
	FindPasswordResetToken(ctx context.Context, token string) (*db.PasswordResetTokenModel, error)
	MarkPasswordResetUsed(ctx context.Context, id string) error
	CreateEmailVerificationToken(ctx context.Context, userID, token string, expiresAt time.Time) error
	FindEmailVerificationToken(ctx context.Context, token string) (*db.EmailVerificationTokenModel, error)
	DeleteEmailVerificationToken(ctx context.Context, id string) error
}

type authRepository struct {
	client *db.PrismaClient
}

// NewAuthRepository creates a new AuthRepository instance.
func NewAuthRepository(client *db.PrismaClient) AuthRepository {
	return &authRepository{
		client: client,
	}
}

func (r *authRepository) FindByEmail(ctx context.Context, email string) (*db.UserModel, error) {
	return r.client.User.FindUnique(db.User.Email.Equals(email)).Exec(ctx)
}

func (r *authRepository) FindByID(ctx context.Context, id string) (*db.UserModel, error) {
	return r.client.User.FindUnique(db.User.ID.Equals(id)).Exec(ctx)
}

func (r *authRepository) ensureProfileAndLeaderboard(ctx context.Context, u *db.UserModel, avatarURL string) {
	if u == nil {
		return
	}
	base := strings.Split(u.Email, "@")[0]
	base = strings.ToLower(strings.ReplaceAll(base, ".", "_"))
	if len(base) < 3 {
		base = "engineer"
	}
	username := fmt.Sprintf("%s_%s", base, u.ID[:6])

	var profileParams []db.UserProfileSetParam
	if avatarURL != "" {
		profileParams = append(profileParams, db.UserProfile.AvatarURL.Set(avatarURL))
	}
	_, _ = r.client.UserProfile.CreateOne(
		db.UserProfile.User.Link(db.User.ID.Equals(u.ID)),
		db.UserProfile.Username.Set(username),
		profileParams...,
	).Exec(ctx)

	_, _ = r.client.LeaderboardEntry.CreateOne(
		db.LeaderboardEntry.User.Link(db.User.ID.Equals(u.ID)),
	).Exec(ctx)
}

func (r *authRepository) CreateUser(ctx context.Context, email, password string, name, role *string) (*db.UserModel, error) {
	var optionalParams []db.UserSetParam
	optionalParams = append(optionalParams, db.User.Password.Set(password))
	if name != nil {
		optionalParams = append(optionalParams, db.User.Name.Set(*name))
	}
	if role != nil {
		optionalParams = append(optionalParams, db.User.Role.Set(db.Role(*role)))
	}

	u, err := r.client.User.CreateOne(
		db.User.Email.Set(email),
		optionalParams...,
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	r.ensureProfileAndLeaderboard(ctx, u, "")
	return u, nil
}

func (r *authRepository) CreateGoogleUser(ctx context.Context, email, name, googleID, avatarURL string) (*db.UserModel, error) {
	u, err := r.client.User.CreateOne(
		db.User.Email.Set(email),
		db.User.Name.Set(name),
		db.User.GoogleID.Set(googleID),
		db.User.EmailVerified.Set(true),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	r.ensureProfileAndLeaderboard(ctx, u, avatarURL)
	return u, nil
}

func (r *authRepository) UpdatePassword(ctx context.Context, userID, hashedPassword string) error {
	_, err := r.client.User.FindUnique(db.User.ID.Equals(userID)).Update(
		db.User.Password.Set(hashedPassword),
	).Exec(ctx)
	return err
}

func (r *authRepository) MarkEmailVerified(ctx context.Context, userID string) error {
	_, err := r.client.User.FindUnique(db.User.ID.Equals(userID)).Update(
		db.User.EmailVerified.Set(true),
	).Exec(ctx)
	return err
}

func (r *authRepository) CreateRefreshToken(ctx context.Context, userID, token string, expiresAt time.Time) (*db.RefreshTokenModel, error) {
	return r.client.RefreshToken.CreateOne(
		db.RefreshToken.Token.Set(token),
		db.RefreshToken.User.Link(db.User.ID.Equals(userID)),
		db.RefreshToken.ExpiresAt.Set(expiresAt),
	).Exec(ctx)
}

func (r *authRepository) FindRefreshToken(ctx context.Context, token string) (*db.RefreshTokenModel, error) {
	return r.client.RefreshToken.FindUnique(
		db.RefreshToken.Token.Equals(token),
	).Exec(ctx)
}

func (r *authRepository) DeleteRefreshToken(ctx context.Context, token string) error {
	_, err := r.client.RefreshToken.FindUnique(
		db.RefreshToken.Token.Equals(token),
	).Delete().Exec(ctx)
	return err
}

func (r *authRepository) DeleteUserRefreshTokens(ctx context.Context, userID string) error {
	_, err := r.client.RefreshToken.FindMany(
		db.RefreshToken.UserID.Equals(userID),
	).Delete().Exec(ctx)
	return err
}

func (r *authRepository) CreatePasswordResetToken(ctx context.Context, userID, token string, expiresAt time.Time) error {
	_, err := r.client.PasswordResetToken.CreateOne(
		db.PasswordResetToken.Token.Set(token),
		db.PasswordResetToken.User.Link(db.User.ID.Equals(userID)),
		db.PasswordResetToken.ExpiresAt.Set(expiresAt),
	).Exec(ctx)
	return err
}

func (r *authRepository) FindPasswordResetToken(ctx context.Context, token string) (*db.PasswordResetTokenModel, error) {
	return r.client.PasswordResetToken.FindUnique(
		db.PasswordResetToken.Token.Equals(token),
	).Exec(ctx)
}

func (r *authRepository) MarkPasswordResetUsed(ctx context.Context, id string) error {
	_, err := r.client.PasswordResetToken.FindUnique(
		db.PasswordResetToken.ID.Equals(id),
	).Update(
		db.PasswordResetToken.Used.Set(true),
	).Exec(ctx)
	return err
}

func (r *authRepository) CreateEmailVerificationToken(ctx context.Context, userID, token string, expiresAt time.Time) error {
	_, err := r.client.EmailVerificationToken.CreateOne(
		db.EmailVerificationToken.Token.Set(token),
		db.EmailVerificationToken.User.Link(db.User.ID.Equals(userID)),
		db.EmailVerificationToken.ExpiresAt.Set(expiresAt),
	).Exec(ctx)
	return err
}

func (r *authRepository) FindEmailVerificationToken(ctx context.Context, token string) (*db.EmailVerificationTokenModel, error) {
	return r.client.EmailVerificationToken.FindUnique(
		db.EmailVerificationToken.Token.Equals(token),
	).Exec(ctx)
}

func (r *authRepository) DeleteEmailVerificationToken(ctx context.Context, id string) error {
	_, err := r.client.EmailVerificationToken.FindUnique(
		db.EmailVerificationToken.ID.Equals(id),
	).Delete().Exec(ctx)
	return err
}
