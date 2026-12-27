import { useEffect, useState } from "react";
import { API_URL } from "../lib/api";

// Loads site-wide popularity stats. Stats are a bonus, so any failure is silent
// and the rest of the page works exactly as before.
export default function usePopularity() {
    const [state, setState] = useState({
        loaded: false,
        bySlug: {},
        trending: [],
        mostPopular: [],
        meta: null
    });

    useEffect(() => {
        const controller = new AbortController();

        fetch(`${API_URL}/api/stats/overview`, { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : Promise.reject(new Error("stats unavailable"))))
            .then((data) => {
                setState({
                    loaded: true,
                    bySlug: Object.fromEntries(data.places.map((item) => [item.slug, item])),
                    trending: data.trending,
                    mostPopular: data.mostPopular,
                    meta: data.meta
                });
            })
            .catch(() => {});

        return () => controller.abort();
    }, []);

    return state;
}
