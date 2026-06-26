import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import "./App.css";
import api from "./api/axios";
import Login from "./pages/Login";
import Events from "./pages/Events";
import CreateEvent from "./pages/CreateEvent";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/AdminDashboard";
import EventDetails from "./pages/EventDetails";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import MyEvents from "./pages/MyEvents";
import EditEvent from "./pages/EditEvent";
import Messages from "./pages/Messages";
import { clearSession, getSession } from "./auth/session";

function Navbar() {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => getSession());
  const [unreadCount, setUnreadCount] = useState(0);

  const token = session?.token;
  const role = session?.role;
  const username = session?.username;
  const userId = session?.userId;
  const isAdmin = role === "ADMIN";
  const isOrganizer = role === "ORGANIZER";
  const isAttendee = role === "ATTENDEE";
  const visibleUnreadCount = token ? unreadCount : 0;

  useEffect(() => {
    const syncSession = () => setSession(getSession());

    window.addEventListener("auth:changed", syncSession);
    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener("auth:changed", syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, []);

  useEffect(() => {
    if (!token || !userId) {
      setUnreadCount(0);
      return;
    }

    let isMounted = true;

    const loadUnreadCount = () => {
      api.get(`/messages/unread-count/${userId}`)
        .then((res) => {
          if (isMounted) {
            setUnreadCount(Number(res.data.count || 0));
          }
        })
        .catch(() => {
          if (isMounted) {
            setUnreadCount(0);
          }
        });
    };

    loadUnreadCount();
    const intervalId = window.setInterval(loadUnreadCount, 30000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [token, userId]);

  const handleLogout = () => {
    clearSession();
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

        {token && (
          <Link className="nav-message-link" to="/messages">
            Messages
            {visibleUnreadCount > 0 && <span className="nav-count">{visibleUnreadCount}</span>}
          </Link>
        )}

        {token && (isAdmin || isOrganizer) && (
          <Link to="/my-events">My Events</Link>
        )}

        {token && (isAdmin || isOrganizer) && (
          <Link to="/create">Create Event</Link>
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
          <Route path="/events/:id/edit" element={<EditEvent />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="/create" element={<CreateEvent />} />
          <Route path="/my-events" element={<MyEvents />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/messages" element={<Messages />} />
        </Routes>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
