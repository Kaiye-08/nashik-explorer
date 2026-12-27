import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthContext } from "./authContext";
import { API_URL } from "../lib/api";
import { loadToken, saveToken } from "../lib/auth";
import { markMergeOnNextLoad, saveTrip } from "../lib/trip";

// Knows who is signed in. Sign-in itself happens with Google's button; this just swaps
// Google's proof for our own session token and keeps it up to date.
function AuthProvider({ children }) {
    const [session, setSession] = useState(() => {
        const token = loadToken();
        return { status: token ? "loading" : "signedOut", user: null, token };
    });
    // Goes up on every deliberate sign-out, so the rest of the app can start from a clean slate.
    const [epoch, setEpoch] = useState(0);

    const tokenRef = useRef(session.token);

    useEffect(() => {
        tokenRef.current = session.token;
    }, [session.token]);

    // The token stopped working (expired, or signed out elsewhere): drop it, keep the page as is.
    const expire = useCallback(() => {
        saveToken("");
        tokenRef.current = "";
        setSession({ status: "signedOut", user: null, token: "" });
    }, []);

    const request = useCallback(
        async (path, options = {}) => {
            const headers = { ...(options.headers || {}) };

            if (tokenRef.current) headers.Authorization = `Bearer ${tokenRef.current}`;
            if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";

            const response = await fetch(`${API_URL}${path}`, { ...options, headers });

            if (response.status === 401 && tokenRef.current) expire();

            return response;
        },
        [expire]
    );

    // On every page load: if a token is saved, ask the server whether it still works.
    useEffect(() => {
        const token = loadToken();

        if (!token) return undefined;

        let cancelled = false;

        fetch(`${API_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` } })
            .then(async (response) => {
                if (cancelled) return;

                if (response.status === 401) {
                    expire();
                    return;
                }

                if (!response.ok) throw new Error("unavailable");

                const data = await response.json();
                const current = data.token || token;

                if (data.token) saveToken(data.token);

                tokenRef.current = current;
                setSession({ status: "signedIn", user: data.user, token: current });
            })
            .catch(() => {
                // Server unreachable: look signed out for now, but keep the token to try again next time.
                if (!cancelled) setSession({ status: "signedOut", user: null, token });
            });

        return () => {
            cancelled = true;
        };
    }, [expire]);

    const signIn = useCallback(async (credential) => {
        try {
            const response = await fetch(`${API_URL}/api/auth/google`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ credential })
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.token || !data.user) {
                return { ok: false, message: data.message || "Sign-in didn't work. Please try again." };
            }

            saveToken(data.token);
            markMergeOnNextLoad();
            tokenRef.current = data.token;
            setSession({ status: "signedIn", user: data.user, token: data.token });

            return { ok: true, user: data.user };
        } catch {
            return { ok: false, message: "Couldn't reach the server. Please check your connection and try again." };
        }
    }, []);

    // Signing out also clears the saved places on this device, so the next person using a
    // shared computer doesn't see them. They stay safe in the account.
    const signOut = useCallback(() => {
        saveToken("");
        saveTrip([]);
        tokenRef.current = "";
        setSession({ status: "signedOut", user: null, token: "" });
        setEpoch((count) => count + 1);
    }, []);

    const value = useMemo(
        () => ({ status: session.status, user: session.user, token: session.token, epoch, signIn, signOut, request }),
        [session, epoch, signIn, signOut, request]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
