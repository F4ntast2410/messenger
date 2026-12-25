import type { ReactNode } from "react";
import { BlossomMark } from "./BlossomMark";

export function AuthLayout({ children }: { children: ReactNode }) {
    return <main className="auth-page">
        <div className="auth-card">
            <section className="auth-art" aria-label="マックス">
                <div className="auth-brand"><BlossomMark className="brand-flower" /><span>マックス</span></div>
                <div className="auth-artwork" aria-hidden="true" />
                <div className="auth-art-copy">
                    <span className="eyebrow">МЕССЕНДЖЕР</span>
                    <h2>Разговоры ближе.</h2>
                    <p>Личные сообщения и групповые чаты в одном месте.</p>
                </div>
            </section>
            <section className="auth-form-panel">{children}</section>
        </div>
    </main>;
}
