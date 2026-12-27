import { createContext } from "react";

export const TripContext = createContext({
    slugs: [],
    count: 0,
    isFull: false,
    has: () => false,
    toggle: () => {},
    remove: () => {},
    clear: () => {}
});
