package httpHandler

import (
	"encoding/json"
	"net/http"
	"user-service/internal/delivery/http/dto"

	"github.com/google/uuid"
)

func (h *UserHandler) UpdateProfileHandler(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(r.Header.Get("X-User-ID"))
	if err != nil {
		w.WriteHeader(401)
		return
	}
	var req struct {
		Name     string `json:"name"`
		Username string `json:"username"`
	}
	if json.NewDecoder(r.Body).Decode(&req) != nil || req.Name == "" || req.Username == "" {
		w.WriteHeader(400)
		return
	}
	user, err := h.UC.UpdateProfile(r.Context(), id, req.Name, req.Username)
	if err != nil {
		http.Error(w, "Не удалось обновить профиль", 400)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(dto.ToDTOMeResponse(user))
}
