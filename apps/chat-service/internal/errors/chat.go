package customErrors

import "errors"

var DirectChatExist = errors.New("direct chat already exists")

var IncorrectChatType = errors.New("incorrect chat type")

var CannotJoinDirectChat = errors.New("cannot join to direct chat")

var ChatNotFound = errors.New("chat not found")

var NoPermission = errors.New("requestor does not have a permission")

var NoUsersInChat = errors.New("no users in chat")

var NotAffected = errors.New("row hasn't updated")

var IncorrectInviteToken = errors.New("incorrect invite token")

var ErrAlreadyMember = errors.New("user already joined this chat")
