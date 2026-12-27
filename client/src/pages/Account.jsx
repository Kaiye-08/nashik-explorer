import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import UserAvatar from "../components/UserAvatar";
import useAuth from "../hooks/useAuth";

function Account() {
    const { status, user, signOut, request } = useAuth();
    const navigate = useNavigate();
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    if (status === "loading") {
        return <main className="auth-page"><p className="auth-note">Loading your account…</p></main>;
    }

    if (status !== "signedIn" || !user) {
        return (
            <main className="auth-page">
                <section className="auth-card">
                    <h1>Account</h1>
                    <p className="auth-lead">You're not signed in.</p>
                    <Link to="/signin?next=/account" className="details-button">Sign in</Link>
                </section>
            </main>
        );
    }

    const leave = (notice) => {
        signOut();
        navigate("/signin", { replace: true, state: { notice } });
    };

    const handleSignOutEverywhere = async () => {
        setBusy(true);
        setError("");

        try {
            const response = await request("/api/me/logout-all", { method: "POST" });

            if (!response.ok && response.status !== 401) throw new Error("failed");

            leave("You've been signed out of all your devices.");
        } catch {
            setError("Couldn't sign you out everywhere. Please try again.");
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        setBusy(true);
        setError("");

        try {
            const response = await request("/api/me", { method: "DELETE" });

            if (!response.ok && response.status !== 401) throw new Error("failed");

            leave("Your account and saved places have been deleted.");
        } catch {
            setError("Couldn't delete your account. Please try again.");
            setBusy(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-card">
                <p className="eyebrow">YOUR ACCOUNT</p>

                <div className="account-profile">
                    <UserAvatar user={user} size={56} />
                    <div>
                        <h1>{user.name}</h1>
                        <p className="auth-note">{user.email}</p>
                    </div>
                </div>

                <p className="auth-lead">
                    Signed in with Google. Your saved places on <Link to="/trip">My Trip</Link> are synced to this account.
                </p>

                {user.isAdmin && (
                    <p className="auth-notice">You're an admin. <Link to="/admin">Open the analytics dashboard</Link></p>
                )}

                <div className="account-actions">
                    <button type="button" onClick={() => leave("You've been signed out.")} disabled={busy}>Sign out</button>
                    <button type="button" onClick={handleSignOutEverywhere} disabled={busy}>Sign out of all devices</button>
                </div>

                {error && <p className="signin-problem" role="alert">{error}</p>}

                <div className="account-danger">
                    <h2>Delete my account</h2>
                    <p className="auth-note">
                        This permanently removes your name, email, picture and saved places from this site. It can't be undone.
                    </p>

                    {confirmingDelete ? (
                        <div className="account-actions">
                            <button type="button" className="account-delete" onClick={handleDelete} disabled={busy}>
                                Yes, delete everything
                            </button>
                            <button type="button" onClick={() => setConfirmingDelete(false)} disabled={busy}>Cancel</button>
                        </div>
                    ) : (
                        <button type="button" className="account-delete-outline" onClick={() => setConfirmingDelete(true)} disabled={busy}>
                            Delete my account…
                        </button>
                    )}
                </div>

                <p className="auth-note"><Link to="/privacy">How your data is used</Link></p>
            </section>
        </main>
    );
}

export default Account;
