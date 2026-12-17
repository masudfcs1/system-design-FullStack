package user

import (
	"strings"
	"time"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/pkg/errors"
)

// IsValidRole checks if a role string matches one of the 5 supported RBAC roles.
func IsValidRole(role string) bool {
	switch role {
	case string(db.RoleUser),
		string(db.RolePremiumUser),
		string(db.RoleInstructor),
		string(db.RoleAdmin),
		string(db.RoleSuperAdmin):
		return true
	default:
		return false
	}
}

// CreateUserRequest defines the incoming payload for creating a new user.
type CreateUserRequest struct {
	Email    string  `json:"email"`
	Name     *string `json:"name,omitempty"`
	Password *string `json:"password,omitempty"`
	Role     *string `json:"role,omitempty"`
}

// Validate validates the CreateUserRequest.
func (r *CreateUserRequest) Validate() error {
	r.Email = strings.TrimSpace(r.Email)
	if r.Email == "" {
		return errors.NewBadRequestError("email is required")
	}
	if !strings.Contains(r.Email, "@") || !strings.Contains(r.Email, ".") {
		return errors.NewBadRequestError("invalid email address format")
	}
	if r.Name != nil {
		trimmed := strings.TrimSpace(*r.Name)
		r.Name = &trimmed
	}
	if r.Role != nil {
		roleUpper := strings.ToUpper(strings.TrimSpace(*r.Role))
		if !IsValidRole(roleUpper) {
			return errors.NewBadRequestError("role must be USER, PREMIUM_USER, INSTRUCTOR, ADMIN, or SUPER_ADMIN")
		}
		r.Role = &roleUpper
	}
	return nil
}

// UpdateUserRequest defines the incoming payload for updating an existing user.
type UpdateUserRequest struct {
	Email  *string `json:"email,omitempty"`
	Name   *string `json:"name,omitempty"`
	Role   *string `json:"role,omitempty"`
	Status *string `json:"status,omitempty"`
}

// Validate validates the UpdateUserRequest.
func (r *UpdateUserRequest) Validate() error {
	if r.Email == nil && r.Name == nil && r.Role == nil && r.Status == nil {
		return errors.NewBadRequestError("at least one field (email, name, role, or status) must be provided to update")
	}
	if r.Email != nil {
		trimmed := strings.TrimSpace(*r.Email)
		if trimmed == "" || !strings.Contains(trimmed, "@") || !strings.Contains(trimmed, ".") {
			return errors.NewBadRequestError("invalid email address format")
		}
		r.Email = &trimmed
	}
	if r.Name != nil {
		trimmed := strings.TrimSpace(*r.Name)
		r.Name = &trimmed
	}
	if r.Role != nil {
		roleUpper := strings.ToUpper(strings.TrimSpace(*r.Role))
		if !IsValidRole(roleUpper) {
			return errors.NewBadRequestError("role must be USER, PREMIUM_USER, INSTRUCTOR, ADMIN, or SUPER_ADMIN")
		}
		r.Role = &roleUpper
	}
	if r.Status != nil {
		stUpper := strings.ToUpper(strings.TrimSpace(*r.Status))
		if stUpper != string(db.UserStatusActive) && stUpper != string(db.UserStatusSuspended) && stUpper != string(db.UserStatusPendingVerification) {
			return errors.NewBadRequestError("status must be ACTIVE, SUSPENDED, or PENDING_VERIFICATION")
		}
		r.Status = &stUpper
	}
	return nil
}

// UserResponse is the clean, sanitized public response representation of a User.
type UserResponse struct {
	ID            string    `json:"id"`
	Email         string    `json:"email"`
	Name          *string   `json:"name,omitempty"`
	Role          string    `json:"role"`
	Status        string    `json:"status"`
	EmailVerified bool      `json:"emailVerified"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

// ToUserResponse converts a database UserModel to a safe UserResponse.
func ToUserResponse(u *UserModel) UserResponse {
	var name *string
	if val, ok := u.Name(); ok {
		name = &val
	}
	role := string(u.Role)
	if role == "" {
		role = string(db.RoleUser)
	}
	status := string(u.Status)
	if status == "" {
		status = string(db.UserStatusActive)
	}

	return UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		Name:          name,
		Role:          role,
		Status:        status,
		EmailVerified: u.EmailVerified,
		CreatedAt:     u.CreatedAt,
		UpdatedAt:     u.UpdatedAt,
	}
}

// ToUserResponseList converts a list of UserModels to UserResponses.
func ToUserResponseList(users []UserModel) []UserResponse {
	res := make([]UserResponse, len(users))
	for i := range users {
		res[i] = ToUserResponse(&users[i])
	}
	return res
}
