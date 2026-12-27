import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import GoogleSignInButton from "../components/GoogleSignInButton";
import useAuth from "../hooks/useAuth";
import { safeNextPath } from "../lib/auth";

function SignIn() {
    const { status, signIn } = useAuth();
    const [params] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const next = safeNextPath(params.get("next"));
    const notice = location.state?.notice;

    if (status === "signedIn") {
        return <Navigate to={next} replace />;
    }

    const handleCredential = async (credential) => {
        setBusy(true);
        setError("");

        const result = await signIn(credential);

        if (result.ok) {
            navigate(next, { replace: true });
        } else {
            setError(result.message);
            setBusy(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-card">
                <p className="eyebrow">WELCOME</p>
                <h1>Sign in</h1>
                <p className="auth-lead">
                    Use your Google account to keep your saved places on every device. There's no new password to make or remember.
                </p>

                {notice && <p className="auth-notice" role="status">{notice}</p>}

                <div className="auth-button-row">
                    <GoogleSignInButton onCredential={handleCredential} />
                </div>

                {busy && <p className="auth-note" role="status">Signing you in…</p>}
                {error && <p className="signin-problem" role="alert">{error}</p>}

                <ul className="auth-keep">
                    <li>We keep your <b>name, email and profile picture</b> from Google, plus your saved places.</li>
                    <li>We never see your Google password.</li>
                    <li>You can delete your account any time from the Account page.</li>
                </ul>

                <p className="auth-note">
                    Signing in is optional. Everything else on the site works without it. <Link to="/privacy">Privacy details</Link>
                </p>
            </section>
        </main>
    );
}

export default SignIn;
