const { OAuth2Client } = require("google-auth-library");

let client = null;

// Checks a Google ID token ("credential") that the browser got from the Sign in with Google button.
// The library downloads Google's public keys and verifies the signature, expiry, issuer and that
// the token was issued for OUR client id (the "audience"). Throws if anything is wrong.
const verifyGoogleCredential = async (credential) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;

    client ||= new OAuth2Client();

    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();

    return {
        googleId: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
        name: payload.name || payload.email,
        picture: typeof payload.picture === "string" && payload.picture.startsWith("https://") ? payload.picture : undefined
    };
};

module.exports = { verifyGoogleCredential };
