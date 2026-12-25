import { useEffect, useId, useRef, type ReactNode } from "react";

export function AppDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        dialog.showModal();
        return () => { if (dialog.open) dialog.close(); };
    }, []);
    return <dialog ref={ref} className="app-dialog" aria-labelledby={titleId}
        onCancel={e => { e.preventDefault(); onClose(); }}
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="dialog-content">
            <header className="dialog-header">
                <h2 id={titleId}>{title}</h2>
                <button type="button" className="dialog-close" aria-label="Закрыть" onClick={onClose}>×</button>
            </header>
            {children}
        </div>
    </dialog>;
}
