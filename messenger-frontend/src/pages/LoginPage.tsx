import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";

export function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();
    const { refetchUser } = useAuth();

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(email, password);
            await refetchUser();
            navigate("/chats");
        } catch (err) {
            setError(err instanceof ApiError && err.status === 400
                ? "Неверная почта или пароль" : "Не удалось войти. Попробуйте ещё раз.");
        } finally { setSubmitting(false); }
    }

    return <AuthLayout>
        <span className="eyebrow">ДОБРО ПОЖАЛОВАТЬ</span>
        <h1>Вход в マックス</h1>
        <p className="auth-description">Войдите, чтобы продолжить общение.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Электронная почта
                <input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <label htmlFor="password">Пароль
                <input id="password" type="password" autoComplete="current-password" placeholder="Введите пароль" value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" disabled={submitting}>{submitting ? "Входим..." : "Войти"}</button>
        </form>
        <p className="auth-switch">Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
    </AuthLayout>;
}
