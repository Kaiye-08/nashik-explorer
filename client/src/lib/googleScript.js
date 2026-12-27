const SCRIPT_URL = "https://accounts.google.com/gsi/client";

let pending = null;

// Loads Google's sign-in script once and resolves with window.google.
export const loadGoogleScript = () => {
    if (typeof window === "undefined") return Promise.reject(new Error("no window"));
    if (window.google?.accounts?.id) return Promise.resolve(window.google);
    if (pending) return pending;

    pending = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.onload = () => (window.google?.accounts?.id ? resolve(window.google) : reject(new Error("Google script missing")));
        script.onerror = () => {
            pending = null; // allow a retry if the network was down
            script.remove();
            reject(new Error("Google script failed to load"));
        };
        document.head.appendChild(script);
    });

    return pending;
};
