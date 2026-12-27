import { firstName } from "../lib/auth";

// Google profile picture, or the person's initial if there isn't one (or it can't load).
function UserAvatar({ user, size = 28 }) {
    const initial = (firstName(user)[0] || "?").toUpperCase();
    const style = { width: size, height: size, fontSize: Math.round(size * 0.45) };

    if (user?.picture && user.picture.startsWith("https://")) {
        return (
            <img
                className="avatar"
                src={user.picture}
                alt=""
                width={size}
                height={size}
                referrerPolicy="no-referrer"
                loading="lazy"
            />
        );
    }

    return <span className="avatar avatar-initial" style={style} aria-hidden="true">{initial}</span>;
}

export default UserAvatar;
