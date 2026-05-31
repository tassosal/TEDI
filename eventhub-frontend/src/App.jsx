import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import "./App.css";
import Login from "./pages/Login";
import Events from "./pages/Events";
import CreateEvent from "./pages/CreateEvent";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/AdminDashboard";
import EventDetails from "./pages/EventDetails";
import Register from "./pages/Register";
import Home from "./pages/Home";

function Navbar() {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const username = localStorage.getItem("username");

  const isAdmin = role === "ADMIN";
  const isOrganizer = role === "ORGANIZER";
  const isAttendee = role === "ATTENDEE";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
    localStorage.removeItem("userId");

    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link className="nav-left" to="/">EventHub</Link>

      <div className="nav-links">
        <Link to="/events">Events</Link>

        {!token && <Link to="/login">Login</Link>}
        {!token && <Link to="/register">Register</Link>}

        {token && isAttendee && (
          <Link to="/my-bookings">My Bookings</Link>
        )}

        {token && (isAdmin || isOrganizer) && (
          <Link to="/create">Create</Link>
        )}

        {token && isAdmin && (
          <Link to="/admin">Admin</Link>
        )}

        {token && (
          <>
            <span>Hi, {username}</span>
            <button className="button secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="app-footer">
      <div>
        <strong>EventHub</strong>
        <span>Event management and ticket reservations.</span>
      </div>

      <div className="footer-links">
        <Link to="/events">Events</Link>
        <Link to="/register">Register</Link>
        <Link to="/login">Login</Link>
      </div>
    </footer>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/create" element={<CreateEvent />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
