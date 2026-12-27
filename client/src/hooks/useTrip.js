import { useContext } from "react";
import { TripContext } from "../context/tripContext";

export default function useTrip() {
    return useContext(TripContext);
}
