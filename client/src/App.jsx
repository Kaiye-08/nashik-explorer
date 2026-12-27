import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";

import PlaceDetails from "./pages/PlaceDetails";
import Home from "./pages/Home";
import Places from "./pages/Places";
import MapPage from "./pages/MapPage";
import About from "./pages/About";
import Planner from "./pages/Planner";
import MyTrip from "./pages/MyTrip";
import AdminStats from "./pages/AdminStats";
import SignIn from "./pages/SignIn";
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import AuthProvider from "./context/AuthProvider";
import TripProvider from "./context/TripProvider";
import useAuth from "./hooks/useAuth";

// After a deliberate sign-out the whole area below restarts from a clean slate (empty saved places).
function SignedInArea({ children }) {
  const { epoch } = useAuth();

  return <TripProvider key={epoch}>{children}</TripProvider>;
}

function App() {
  return (
    <BrowserRouter>
    <AuthProvider>
    <SignedInArea>
    <Navbar />
    <Routes>
      <Route path="/" element={<Home />}/>
      <Route path="/places" element={<Places />}/>
      <Route path="/map" element={<MapPage />}/>
      <Route path="/about" element={<About />}/>
      <Route path="/planner" element={<Planner />}/>
      <Route path="/trip" element={<MyTrip />}/>
      <Route path="/admin" element={<AdminStats />}/>
      <Route path="/signin" element={<SignIn />}/>
      <Route path="/account" element={<Account />}/>
      <Route path="/privacy" element={<Privacy />}/>
      <Route path="/places/:slug" element={<PlaceDetails />}/>
    </Routes>
    </SignedInArea>
    </AuthProvider>
    </BrowserRouter>
  );
}

export default App;