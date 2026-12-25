import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Message, MessageMenuPosition, User } from "../api/types";

interface Props {
    message: Message;
    isOwn: boolean;
    readers: User[];
    position: MessageMenuPosition;
    onClose: () => void;
    onReply: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export function MessageContextMenu({ message, isOwn, readers, position, onClose, onReply, onEdit, onDelete }: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [point, setPoint] = useState({ left: position.x, top: position.y });
    useLayoutEffect(() => {
        const rect = ref.current?.getBoundingClientRect();
        if (rect) setPoint({
            left: Math.max(8, Math.min(position.x, window.innerWidth - rect.width - 8)),
            top: Math.max(8, Math.min(position.y, window.innerHeight - rect.height - 8)),
        });
    }, [position]);
    useEffect(() => {
        function pointer(event: PointerEvent) {
            if (!ref.current?.contains(event.target as Node)) onClose();
        }
        function key(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
        document.addEventListener("pointerdown", pointer);
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("pointerdown", pointer);
            document.removeEventListener("keydown", key);
        };
    }, [onClose]);
    return createPortal(
        <div ref={ref} className="context-menu" role="menu" style={{ position: "fixed", ...point }}>
            {!message.is_deleted && <button role="menuitem" onClick={onReply}>Ответить</button>}
            {isOwn && !message.is_deleted && <>
                <button role="menuitem" onClick={onEdit}>Изменить</button>
                <button role="menuitem" className="danger" onClick={onDelete}>Удалить</button>
            </>}
            {isOwn && <details><summary>Прочитали ({readers.length})</summary>
                {readers.map(reader => <div key={reader.id}>{reader.name}</div>)}
            </details>}
        </div>, document.body);
}
