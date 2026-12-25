package handler

import (
	"chat-service/internal/delivery/http/dto"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"

	"github.com/google/uuid"
)

func (h *Handler) HandleChangeMessage(w http.ResponseWriter, r *http.Request) {
	chatID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		http.Error(w, "Invalid chat", 400)
		return
	}
	messageID, err := uuid.Parse(r.PathValue("messageId"))
	if err != nil {
		http.Error(w, "Invalid message", 400)
		return
	}
	userID, err := uuid.Parse(r.Header.Get("X-User-ID"))
	if err != nil {
		w.WriteHeader(401)
		return
	}
	var content *string
	if r.Method == http.MethodPut {
		var req struct {
			Content string `json:"content"`
		}
		if json.NewDecoder(r.Body).Decode(&req) != nil || len(req.Content) == 0 {
			http.Error(w, "Invalid content", 400)
			return
		}
		content = &req.Content
	}
	msg, err := h.ChatService.ChangeMessage(r.Context(), chatID, messageID, userID, content)
	if errors.Is(err, sql.ErrNoRows) {
		w.WriteHeader(404)
		return
	}
	if err != nil {
		w.WriteHeader(500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(dto.ToResponse(msg))
}

func (h *Handler) HandleChatAction(w http.ResponseWriter, r *http.Request) {
	chatID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		w.WriteHeader(400)
		return
	}
	userID, err := uuid.Parse(r.Header.Get("X-User-ID"))
	if err != nil {
		w.WriteHeader(401)
		return
	}
	if r.PathValue("id") != "" && r.URL.Path == "/api/v1/chats/"+r.PathValue("id")+"/history" {
		err = h.ChatService.ClearHistory(r.Context(), chatID, userID)
	} else {
		err = h.ChatService.DeleteChatForUser(r.Context(), chatID, userID)
	}
	if err != nil {
		w.WriteHeader(500)
		return
	}
	w.WriteHeader(204)
}
