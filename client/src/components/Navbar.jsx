import {Link} from "react-router-dom";
import UserAvatar from "./UserAvatar";
import useAuth from "../hooks/useAuth";
import useTrip from "../hooks/useTrip";
import { firstName } from "../lib/auth";

function Navbar() {
    const { count } = useTrip();
    const { status, user } = useAuth();

    return (
        <nav className="navbar">
            <Link to="/" className="logo">
            Nashik Explorer
            </Link>

            <div className="nav-links">
                <Link to="/">Home</Link>
                <Link to="/places">Explore Places</Link>
                <Link to="map">Map</Link>
                <Link to="/planner">Trip Planner</Link>
                <Link to="/trip" className="nav-trip">
                    My Trip
                    {count > 0 && <span className="nav-badge" aria-label={`${count} saved`}>{count}</span>}
                </Link>
                <Link to="/about">About</Link>
                {status === "signedIn" && user ? (
                    <Link to="/account" className="nav-user" aria-label={`Account: ${user.name}`}>
                        <UserAvatar user={user} />
                        <span>{firstName(user)}</span>
                    </Link>
                ) : status === "signedOut" ? (
                    <Link to="/signin" className="nav-signin">Sign in</Link>
                ) : null}
            </div>
        </nav>
    );
}

export default Navbar;