import { AppDialog } from "./AppDialog";

export function DeleteMessageDialog({ onClose, onConfirm, pending, error }: {
    onClose: () => void;
    onConfirm: () => void;
    pending: boolean;
    error: string;
}) {
    return <AppDialog title="Удалить сообщение?" onClose={() => { if (!pending) onClose(); }}>
        <div className="delete-message-notice">
            <span className="delete-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7" /></svg>
            </span>
            <p>Сообщение исчезнет из истории чата у всех участников.</p>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
            <button type="button" disabled={pending} onClick={onClose}>Отмена</button>
            <button type="button" className="destructive-button" disabled={pending} onClick={onConfirm}>
                {pending ? "Удаление..." : "Удалить"}
            </button>
        </div>
    </AppDialog>;
}
