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

func (h *Handler) HandleJoinToChat(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Header.Get("X-User-ID")
	senderID, err := uuid.Parse(userIDStr)
	if err != nil {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}
	inviteToken := r.PathValue("token")
	err = h.ChatService.JoinToChat(r.Context(), inviteToken, senderID)
	if err != nil {
		if errors.Is(err, customErrors.ErrAlreadyMember) {
			h.Logger.Info(err.Error())
			w.WriteHeader(http.StatusConflict)
			return
		} else if errors.Is(err, customErrors.IncorrectInviteToken) {
			h.Logger.Warn(err.Error())
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		h.Logger.Error("failed to join to chat", slog.String("error", err.Error()))
		w.WriteHeader(http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
}

func (h *Handler) HandleGetChatInviteInfo(w http.ResponseWriter, r *http.Request) {
	inviteToken := r.PathValue("token")
	info, err := h.ChatService.GetChatInviteInfo(r.Context(), inviteToken)
	if err != nil {
		if errors.Is(err, customErrors.IncorrectInviteToken) {
			h.Logger.Warn(err.Error())
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		h.Logger.Error("failed to get chat info", slog.String("error", err.Error()))
		w.WriteHeader(http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(dto.ToDTOChatInviteInfo(info))
	w.WriteHeader(http.StatusOK)
}
