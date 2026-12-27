import { useEffect, useMemo, useRef, useState } from "react";
import { TripContext } from "./tripContext";
import useAuth from "../hooks/useAuth";
import { MAX_TRIP, loadTrip, mergeTrips, saveTrip, takeMergeFlag } from "../lib/trip";

// Holds the visitor's saved places for the whole app. They always live in localStorage; when the
// person is signed in they are also kept in their account, so they follow them between devices.
function TripProvider({ children }) {
    const { status, token, request } = useAuth();
    const [slugs, setSlugs] = useState(loadTrip);
    const [synced, setSynced] = useState(false); // true once this session's account list has been loaded
    const lastSaved = useRef(null); // what the account is known to hold, as JSON

    useEffect(() => {
        saveTrip(slugs);
    }, [slugs]);

    // Signed in: load the account's list. Right after signing in, combine it with this device's list;
    // on later page loads the account is the truth (so a place removed elsewhere stays removed).
    useEffect(() => {
        if (status !== "signedIn" || !token) return undefined;

        let cancelled = false;

        (async () => {
            try {
                const response = await request("/api/me/trip");

                if (!response.ok || cancelled) return;

                const data = await response.json();
                const account = Array.isArray(data.slugs) ? data.slugs : [];
                const combine = takeMergeFlag();

                lastSaved.current = JSON.stringify(account);
                setSlugs((device) => (combine ? mergeTrips(account, device) : account.slice(0, MAX_TRIP)));
                setSynced(true);
            } catch {
                // offline: keep using this device's list; it will sync on a later visit
            }
        })();

        return () => {
            cancelled = true;
            setSynced(false);
        };
    }, [status, token, request]);

    // Signed in and loaded: send changes to the account (waits a moment so quick taps go out as one save).
    useEffect(() => {
        if (!synced || status !== "signedIn") return undefined;

        const json = JSON.stringify(slugs);

        if (json === lastSaved.current) return undefined;

        const timer = setTimeout(async () => {
            try {
                const response = await request("/api/me/trip", { method: "PUT", body: JSON.stringify({ slugs }) });

                if (response.ok) lastSaved.current = json;
            } catch {
                // the next change will try again
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [slugs, synced, status, request]);

    const value = useMemo(
        () => ({
            slugs,
            count: slugs.length,
            isFull: slugs.length >= MAX_TRIP,
            has: (slug) => slugs.includes(slug),
            toggle: (slug) =>
                setSlugs((current) => {
                    if (current.includes(slug)) return current.filter((item) => item !== slug);
                    return current.length >= MAX_TRIP ? current : [...current, slug];
                }),
            remove: (slug) => setSlugs((current) => current.filter((item) => item !== slug)),
            clear: () => setSlugs([])
        }),
        [slugs]
    );

    return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export default TripProvider;
