import { useEffect, useRef, useState } from "react";
import { loadGoogleScript } from "../lib/googleScript";

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Google's own "Continue with Google" button. Google shows its sign-in popup and hands us
// a signed proof of who the person is (the credential); we pass it on to our server.
function GoogleSignInButton({ onCredential }) {
    const holder = useRef(null);
    const latest = useRef(onCredential);
    const [problem, setProblem] = useState("");

    useEffect(() => {
        latest.current = onCredential;
    }, [onCredential]);

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return undefined;

        let cancelled = false;

        loadGoogleScript()
            .then((google) => {
                if (cancelled || !holder.current) return;

                google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    auto_select: false,
                    callback: (response) => {
                        if (response?.credential) latest.current(response.credential);
                    }
                });

                // Google draws the button at a fixed pixel width (200 to 400), so fit it to the space we have.
                const available = Math.floor(holder.current.clientWidth) || 280;

                google.accounts.id.renderButton(holder.current, {
                    theme: "outline",
                    size: "large",
                    shape: "pill",
                    text: "continue_with",
                    logo_alignment: "left",
                    width: Math.max(200, Math.min(280, available))
                });
            })
            .catch(() => {
                if (!cancelled) setProblem("Couldn't load Google sign-in. Check your connection, or turn off any content blocker for this site, then reload.");
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (!GOOGLE_CLIENT_ID) {
        return (
            <p className="signin-problem" role="alert">
                Google sign-in isn't set up yet. The site owner needs to add a Google client ID.
            </p>
        );
    }

    return (
        <>
            <div ref={holder} className="google-button-holder" aria-label="Sign in with Google" />
            {problem && <p className="signin-problem" role="alert">{problem}</p>}
        </>
    );
}

export default GoogleSignInButton;
