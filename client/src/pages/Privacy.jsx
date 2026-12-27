import { Link } from "react-router-dom";

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL;

function Privacy() {
    return (
        <main className="auth-page">
            <article className="auth-card privacy-card">
                <p className="eyebrow">PRIVACY</p>
                <h1>How Nashik Explorer uses your data</h1>
                <p className="auth-note">Last updated: December 2026</p>

                <h2>If you just browse</h2>
                <p>
                    To see which places are popular, the site records visits to place pages, and taps on "Get directions" and
                    "Search stays". Each browser gets a random ID so one person isn't counted twice. This ID is not linked to
                    your name, email or location. These records are deleted automatically after about 13 months.
                </p>
                <p>
                    Places you save in My Trip are kept in your own browser. Clearing this site's data in your browser removes them.
                </p>

                <h2>If you sign in with Google</h2>
                <p>
                    We receive your <b>name, email address, profile picture and Google account ID</b> from Google. We also store
                    your saved places so they follow you between devices. We never see or store your Google password, and
                    we don't receive anything else from your Google account.
                </p>
                <p>
                    We use this only to run your account. We don't sell your data, share it for advertising, or email you.
                    Visit statistics stay anonymous and are never linked to your account.
                </p>

                <h2>Your choices</h2>
                <ul>
                    <li>Sign out at any time, or sign out of all devices, from the <Link to="/account">Account</Link> page.</li>
                    <li>Delete your account from the same page. This removes your name, email, picture and saved places.</li>
                    <li>Signing in is optional. The rest of the site works without it.</li>
                </ul>

                <h2>Other services involved</h2>
                <ul>
                    <li><b>Google</b> handles the sign-in itself.</li>
                    <li>
                        <b>Trip Planner:</b> the questions you type are sent to an AI service to write the answers. Please don't
                        include personal details in them.
                    </li>
                    <li>The site and its database are run on hosting services (Render and MongoDB Atlas).</li>
                    <li>Links to Google Maps and Airbnb open those websites, which have their own privacy rules.</li>
                </ul>

                {CONTACT_EMAIL && (
                    <>
                        <h2>Questions</h2>
                        <p>Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
                    </>
                )}
            </article>
        </main>
    );
}

export default Privacy;
