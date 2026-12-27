# Nashik Explorer 🗺️

**Discover Nashik, one destination at a time.**

Nashik Explorer is a full-stack tourism website designed to help visitors discover temples, historical landmarks, forts, waterfalls, museums, vineyards, and other attractions across Nashik, Maharashtra, India.

The platform brings destination information, interactive maps, and travel-planning details together in one place, making it easier to explore the city and its surroundings.

🌐 **Live Demo:** [explore-nashik.onrender.com](https://explore-nashik.onrender.com/)

## ✨ Features

- **Explore 33 Destinations:** Browse a curated collection of places across Nashik.
- **Interactive Map:** View destinations on a Leaflet-powered map with clickable markers and destination details.
- **Search and Filtering:** Find places using the search bar and category filters.
- **Detailed Destination Pages:** Explore individual pages containing destination information, images, and travel details.
- **Travel Planning:** View estimated distances and travel durations from three reference points:
  - CBS Nashik (Central Bus Stand)
  - Nashik Airport
  - Nashik Road Railway Station
- **Visit Information:** Find details such as recommended visiting periods and entry information where available.
- **Google Maps Integration:** Open destination locations and access directions through Google Maps.
- **Responsive Interface:** Browse destinations through a dedicated web interface.
- **Popularity Stats:** Every place gets a 0-100 popularity score, "Popular" and "Trending" badges, a Trending section on the home page, and a stats panel on each destination page. Scores blend Google ratings/review counts with visits to this site.
- **Explore Page Filters:** Search by name, type or area, filter by category, and sort by Most popular, Trending, Nearest to the city or A-Z.
- **My Trip:** Save places with the ♡ button, review them on the My Trip page, and open one Google Maps route through all of them. Saved on the visitor's own device.
- **Sign in with Google (optional):** Visitors can sign in with Google (no passwords are stored) so My Trip follows them between devices, with sign-out, sign-out-of-all-devices and delete-account options and a Privacy page.
- **Owner Dashboard:** A protected analytics page at `/admin` (admin Google accounts, or a shared token) with visit totals, a 30-day chart and a sortable table of every place (CSV download included).
- **Stay Nearby:** Each destination page links to Airbnb's own search for stays within 5, 10 or 25 km of the place.
- **AI Trip Planner:** Pick trip length, who's travelling and interests (plus any saved places), press Generate, then ask follow-ups. It only uses the destinations on this site and their popularity data.
- **About Page:** Learn more about the project.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, MongoDB, Mongoose |
| Maps | Leaflet, OpenStreetMap |
| Deployment | Render |

## 📂 Project Structure

```text
nashik-explorer/
├── client/
│   ├── public/
│   │   └── images/
│   └── src/
│       ├── components/
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Places.jsx
│       │   ├── PlaceDetails.jsx
│       │   ├── MapPage.jsx
│       │   └── About.jsx
│       └── App.jsx
├── server/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── seed.js
│   └── ...
├── .env.example
├── .gitignore
└── README.md
```

*Note: The structure above highlights the main application areas. Individual filenames and folders may vary as the project evolves.*

## 🚀 Getting Started

Follow these steps to run Nashik Explorer locally.

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) and npm
- [Git](https://git-scm.com/)
- A MongoDB database, such as [MongoDB Atlas](https://www.mongodb.com/atlas)

### 1. Clone the repository

```bash
git clone https://github.com/Kaiye-08/nashik-explorer.git
cd nashik-explorer
```

### 2. Configure the backend

Navigate to the server directory and install its dependencies:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure the environment variables expected by the backend.

For example, if your server uses these variable names:

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

Use your own MongoDB connection string and the variable names required by your server configuration. Never commit credentials or secrets to GitHub.

### 3. Seed the database

If you want to populate your database with the project's destination data, run the seed script from the `server` directory:

```bash
node seed.js
```

Ensure your MongoDB connection is configured before running the script.

### 4. Start the backend

From the `server` directory, run the command configured in your server's `package.json`. For example, if your project uses Node's standard entry point:

```bash
node server.js
```

If your entry file or npm script has a different name, use the corresponding command.

### 5. Set up the frontend

Open a second terminal in the repository root and run:

```bash
cd client
npm install
npm run dev
```

Vite will display the local development URL in your terminal. Open that URL in your browser.

Make sure the frontend API configuration points to your local backend while developing locally.

## 📊 Popularity Stats, Stays & Trip Planner

### How popularity works

- The site records anonymous visits to each destination page (plus clicks on "Get directions" and "Search stays"). Repeat views by the same browser within 30 minutes are ignored, and events are deleted after about 13 months. No names, emails or IP addresses are stored; each browser just gets a random id.
- **Google ratings are optional.** Skip them and the site ranks purely on visits (the Google rating chips and the "Most popular" / "Trending" sort options simply stay hidden until there is data). To add them later, with no API key: open `server/data/googleRatings.json`, look each place up on Google Maps, and type its star rating and review count in place of `null` (leave `null` if you can't find it). Update `asOf`, then run `npm run apply:ratings` from `server/` (add `-- --dry-run` to preview). Refresh the numbers every month or two. Ratings you copy by hand are a snapshot, so the date matters.
- Optional and paid: `npm run sync:google` fetches the same numbers automatically from Google's Places API (needs a Google Cloud billing account and `GOOGLE_MAPS_API_KEY`). It also warns when a place's pin in `seed.js` is more than 1.5 km from Google's pin.
- The score blends both sources. With little traffic it leans on Google ratings; as the site gets more visitors, its own numbers count for more (up to 70%). Site visits only count once there are at least 30 weighted visits in total, and a place nobody has visited stays unranked, so a handful of test clicks can't produce a fake "100/100".
- **Trending** = at least 5 visits in the last 7 days and 25% more than the previous 7 days.
- Google's terms limit how its data may be stored and used, and I can't confirm what applies to hand-copied ratings. Treat them as dated snapshots, show them as "on Google", and check Google's current terms if the site grows.

### Environment variables (`server/.env`)

See `.env.example`. New ones: `ADMIN_TOKEN` (a password you invent, at least 8 characters, for `/admin`; leave empty to keep the dashboard off), `GOOGLE_MAPS_API_KEY` (optional automatic sync only), `GROQ_API_KEY` or `ANTHROPIC_API_KEY` for the trip planner (Groq has a free tier; if both are set, Groq is used unless `AI_PROVIDER` says otherwise), plus optional `GROQ_MODEL`, `ANTHROPIC_MODEL` and `AI_DAILY_LIMIT`. API keys stay on the server and are never sent to the browser.

### New API routes

| Route | Description |
|---|---|
| `POST /api/stats/event` | Records a `view`, `directions` or `stay` event. |
| `GET /api/stats/overview` | Scores for all places plus the trending and most-popular lists. |
| `GET /api/stats/places/:slug` | Stats and a 30-day visit series for one place. |
| `POST /api/ai/chat` | Trip planner. Accepts free text, or `preferences` (days, group, interests, mustInclude) chosen from fixed lists. Rate limited, with a daily cap. |
| `POST /api/auth/google` | Exchanges a Google sign-in for our session token. |
| `GET /api/me`, `DELETE /api/me` | Who am I (and refresh the token) / delete my account. |
| `POST /api/me/logout-all` | Sign out of every device. |
| `GET /api/me/trip`, `PUT /api/me/trip` | The signed-in person's saved places. |
| `GET /api/admin/dashboard` | Owner analytics. Needs a signed-in admin account (`ADMIN_EMAILS`) or the `x-admin-token` header matching `ADMIN_TOKEN`. |

### After pulling these changes

```bash
cd server
npm install
node seed.js          # re-run so the corrected map pins reach your database
npm run apply:ratings # after filling in data/googleRatings.json (no API key needed)
npm test              # runs the server tests
```

### Sign in with Google

How it works: the visitor presses Google's own button, Google proves who they are, our server checks that proof with Google's public keys and then gives the browser its own 7-day session token. Nothing about passwords is ever stored. The server keeps each person's Google ID, name, email, picture and saved places.

Setup (once):
1. In Google Cloud, create a **new project** (don't reuse an old one). Open **Google Auth Platform** (older name: OAuth consent screen) and fill in the **Branding** page: app name, support email, and your site's **Privacy Policy link** (`https://YOUR-SITE/privacy`) and home page. Menu names change from time to time.
2. Create a client: **Clients -> Create client -> Web application**. Under **Authorized JavaScript origins** add `http://localhost`, `http://localhost:5173` and your live site's address (scheme and host only, no path or trailing slash). No redirect URI is needed.
3. Copy the **Client ID** (not the secret) into `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env`.
4. Create `AUTH_SECRET` (command in `.env.example`) and set `ADMIN_EMAILS` to the Google emails that may open `/admin`.
5. Set the same three server values (and `VITE_GOOGLE_CLIENT_ID` for the website build) in Render, then redeploy.
6. While the Google app is in **Testing** mode only accounts you list as test users can sign in. To open it to everyone, publish the app (Audience page). For basic sign-in (name, email, picture) Google does not require a full review, but check their current rules.

Security notes: the session token is kept in the browser's local storage (the site and API live on different addresses, which rules out the safer cookie approach), so never add third-party scripts you don't trust to the site. A token is rejected if it is expired, forged, signed out everywhere, or its account was deleted. Only Google accounts with a verified email can sign in.

### Notes on Airbnb

Airbnb has no public listings API, and scraping it is against its terms, so the site doesn't show listings itself. It links to Airbnb's own search instead. Curated homestay recommendations can be added later.

## 🗺️ Application Pages

| Page | Description |
|---|---|
| Home | Introduces the destination explorer and featured places. |
| Places | Browse and search the destination collection. |
| Map | Explore destinations through an interactive map and clickable markers. |
| Destination Details | View information about a selected destination. |
| About | Learn about Nashik Explorer. |

## 🗄️ Database

Nashik Explorer uses MongoDB to store destination information.

Each destination record can contain information such as:

- Destination name and URL slug
- Category and descriptions
- Address and geographic coordinates
- Distances and estimated travel durations from reference locations
- Recommended visiting period
- Entry information
- Image references and featured status

The `server/seed.js` script populates or updates destination records using their slugs.

## 🌐 Deployment

The live application is available at:

**[https://explore-nashik.onrender.com/](https://explore-nashik.onrender.com/)**

The project is deployed using Render. The frontend is hosted as a static site, while the backend and database configuration support the application's data requests.

## ⚠️ Notes

- Destination information, coordinates, distances, and travel durations should be independently verified before being relied upon for travel decisions.
- Travel durations are estimates and may differ from actual journey times.
- Local development requires the appropriate backend environment variables and database access.
- Keep database credentials and other secrets in environment variables rather than committing them to the repository.

## 👩‍💻 Author

**Kaiye-08**
---

Built to make exploring Nashik easier, one destination at a time. ❤️
