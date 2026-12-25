package hub

import (
	"encoding/json"
	"testing"

	"github.com/google/uuid"
)

func TestSendToUser(t *testing.T) {
	id := uuid.New()
	client := &Client{userID: id, send: make(chan []byte, 1)}
	h := New(nil, nil)
	h.clients[id] = client
	h.SendToUser(id, map[string]string{"type": "CHAT_CREATED"})
	select {
	case data := <-client.send:
		var event map[string]string
		if err := json.Unmarshal(data, &event); err != nil || event["type"] != "CHAT_CREATED" {
			t.Fatalf("unexpected event: %s, %v", data, err)
		}
	default:
		t.Fatal("event was not delivered")
	}
	h.SendToUser(uuid.New(), nil)
}
