import { createContext } from "react";

// status: "loading" (checking a saved session) | "signedIn" | "signedOut"
export const AuthContext = createContext({
    status: "signedOut",
    user: null,
    token: "",
    epoch: 0,
    signIn: async () => ({ ok: false, message: "Sign-in isn't available." }),
    signOut: () => {},
    request: (path, options) => fetch(path, options)
});
