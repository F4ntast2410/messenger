package handler

import (
	"chat-service/internal/delivery/http/dto"
	customErrors "chat-service/internal/errors"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"github.com/google/uuid"
)

func (h *Handler) HandleSendMessage(w http.ResponseWriter, r *http.Request) {

	userIDStr := r.Header.Get("X-User-ID")
	senderID, err := uuid.Parse(userIDStr)
	if err != nil {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}

	var req dto.SendMessageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.Logger.Debug("failed to decode json", slog.String("error", err.Error()))
		w.WriteHeader(http.StatusBadRequest)
		return
	}
	chatIDStr := r.PathValue("id")
	chatID, err := uuid.Parse(chatIDStr)
	if err != nil {
		h.Logger.Warn("failed to send message", slog.String("error", err.Error()))
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	msg, err := h.ChatService.SendMessage(r.Context(), chatID, senderID, req.ReplyToID, req.Content)
	if err != nil {
		if errors.Is(err, customErrors.NotAffected) {
			h.Logger.Error(err.Error())
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		h.Logger.Error("failed to send message", slog.String("error", err.Error()))
		w.WriteHeader(http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(dto.ToResponse(msg))
}
