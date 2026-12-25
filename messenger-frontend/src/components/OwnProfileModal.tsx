import { useState } from "react";
import { updateProfile } from "../api/users";
import { useAuth } from "../context/AuthContext";

export function OwnProfileModal({ onClose }: { onClose: () => void }) {
    const { user, refetchUser } = useAuth();
    const [name, setName] = useState(user?.name ?? "");
    const [username, setUsername] = useState(user?.username ?? "");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    return <div className="modal-backdrop" onClick={onClose}>
        <form className="profile-form" onClick={e => e.stopPropagation()} onSubmit={async e => {
            e.preventDefault();
            setSaving(true);
            try {
                await updateProfile(name, username);
                await refetchUser();
                onClose();
            } catch { setError("Не удалось сохранить профиль. Проверьте имя пользователя."); }
            finally { setSaving(false); }
        }}>
            <h2>Мой профиль</h2>
            <label>Имя<input value={name} onChange={e => setName(e.target.value)} required /></label>
            <label>Юзернейм<input value={username} onChange={e => setUsername(e.target.value)} required /></label>
            <label>Почта<input value={user?.email ?? ""} readOnly /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div><button type="button" onClick={onClose}>Закрыть</button> <button className="primary-button" disabled={saving}>Сохранить</button></div>
        </form>
    </div>;
}
