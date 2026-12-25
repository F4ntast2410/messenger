import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api/auth";
import { ApiError } from "../api/client";
import { AuthLayout } from "../components/AuthLayout";

export function RegisterPage() {
    const [name, setName] = useState("");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await register(email, username, name, password);
            navigate("/login");
        } catch (err) {
            setError(err instanceof ApiError && err.status === 400
                ? "Эта почта или юзернейм уже используются." : "Не удалось зарегистрироваться.");
        } finally { setSubmitting(false); }
    }

    return <AuthLayout>
        <span className="eyebrow">НОВЫЙ АККАУНТ</span>
        <h1>Регистрация</h1>
        <p className="auth-description">Создайте профиль в マックス.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
            <label>Имя<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></label>
            <label>Юзернейм<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required /></label>
            <label>Электронная почта<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>
            <label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" required /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" disabled={submitting}>{submitting ? "Создаём..." : "Зарегистрироваться"}</button>
        </form>
        <p className="auth-switch">Есть аккаунт? <Link to="/login">Войти</Link></p>
    </AuthLayout>;
}
