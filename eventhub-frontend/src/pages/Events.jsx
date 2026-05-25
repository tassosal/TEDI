import { useEffect, useState } from "react";
import api from "../api/axios";
import { Link } from "react-router-dom";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [bookingForm, setBookingForm] = useState({});
  const token = localStorage.getItem("token");

  const [filters, setFilters] = useState({
    title: "",
    city: "",
    category: "",
    status: ""
  });

  const loadEvents = () => {
    api.get("/events")
      .then((res) => setEvents(res.data))
      .catch((err) => console.error("EVENTS ERROR:", err));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handlePublish = async (id) => {
    try {
      const res = await api.put(`/events/${id}/publish`);
      setEvents((prev) => prev.map((event) => (event.id === id ? res.data : event)));
      alert("Event published successfully");
    } catch (err) {
      console.error("PUBLISH ERROR:", err);
      alert(err.response?.data?.error || "Failed to publish event");
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await api.put(`/events/${id}/cancel`);
      setEvents((prev) => prev.map((event) => (event.id === id ? res.data : event)));
      alert("Event cancelled");
    } catch (err) {
      console.error("CANCEL ERROR:", err);
      alert(err.response?.data?.error || "Failed to cancel event");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this event?");
    if (!confirmed) return;

    try {
      await api.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((event) => event.id !== id));
      alert("Event deleted");
    } catch (err) {
      console.error("DELETE ERROR:", err);
      alert(err.response?.data?.error || "Failed to delete event");
    }
  };

  const handleBookingChange = (eventId, field, value) => {
    setBookingForm((prev) => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        [field]: value
      }
    }));
  };

  const handleBook = async (eventItem) => {
    const form = bookingForm[eventItem.id] || {};

    const attendeeId = Number(localStorage.getItem("userId"));
    const ticketTypeId = Number(form.ticketTypeId);
    const numberOfTickets = Number(form.numberOfTickets);

    if (!attendeeId) {
      alert("You must login first");
      return;
    }

    if (!ticketTypeId || !numberOfTickets) {
      alert("Select ticket type and number of tickets");
      return;
    }

    try {
      const res = await api.post("/bookings", {
        attendeeId,
        eventId: eventItem.id,
        ticketTypeId,
        numberOfTickets
      });

      alert(`Booking created successfully. Booking id: ${res.data.id}`);
      loadEvents();
    } catch (err) {
      console.error("BOOKING ERROR:", err);
      alert(err.response?.data?.error || "Failed to create booking");
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async () => {
    try {
      if (filters.title.trim()) {
        const res = await api.get(`/events/search?title=${filters.title}`);
        setEvents(res.data);
        return;
      }

      const params = new URLSearchParams();

      if (filters.city.trim()) params.append("city", filters.city);
      if (filters.category.trim()) params.append("category", filters.category);
      if (filters.status.trim()) params.append("status", filters.status);

      const query = params.toString();

      const res = query
        ? await api.get(`/events/filter?${query}`)
        : await api.get("/events");

      setEvents(res.data);
    } catch (err) {
      console.error("SEARCH/FILTER ERROR:", err);
      alert(err.response?.data?.error || "Failed to filter events");
    }
  };

  const handleClearFilters = () => {
    setFilters({
      title: "",
      city: "",
      category: "",
      status: ""
    });

    loadEvents();
  };

  return (
    <div>
      <h2 className="page-title">Events</h2>

      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="filter-grid">
          <input
            className="input"
            name="title"
            placeholder="Search by title"
            value={filters.title}
            onChange={handleFilterChange}
          />

          <input
            className="input"
            name="city"
            placeholder="Filter by city"
            value={filters.city}
            onChange={handleFilterChange}
          />

          <input
            className="input"
            name="category"
            placeholder="Filter by category"
            value={filters.category}
            onChange={handleFilterChange}
          />

          <select
            className="select"
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          <button className="button" onClick={handleSearch}>
            Search
          </button>

          <button className="button secondary" onClick={handleClearFilters}>
            Clear
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="card empty-state">No events found.</div>
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <div key={event.id} className="card event-card">
              <h3>{event.title}</h3>

              <div className="event-meta">
                <div><strong>Category:</strong> {event.category}</div>
                <div><strong>Type:</strong> {event.eventType}</div>
                <div><strong>Venue:</strong> {event.venue}</div>
                <div><strong>City:</strong> {event.city}</div>
              </div>

              <span
                className={`badge ${
                  event.status?.toLowerCase() === "published"
                    ? "published"
                    : "draft"
                }`}
              >
                {event.status}
              </span>

              <div className="actions">
                <Link className="button secondary" to={`/events/${event.id}`}>
                  Details
                </Link>

                {event.status === "DRAFT" && (
                  <button className="button" onClick={() => handlePublish(event.id)}>
                    Publish
                  </button>
                )}

                {event.status === "PUBLISHED" && (
                  <button className="button secondary" onClick={() => handleCancel(event.id)}>
                    Cancel
                  </button>
                )}

                <button className="button secondary" onClick={() => handleDelete(event.id)}>
                  Delete
                </button>
              </div>

              {event.status === "PUBLISHED" && token &&(
                <div style={{ marginTop: "18px" }}>
                  <h4 style={{ marginBottom: "10px" }}>Book tickets</h4>

                  <div className="form-grid">

                    <select
                      className="select"
                      value={bookingForm[event.id]?.ticketTypeId || ""}
                      onChange={(e) =>
                        handleBookingChange(event.id, "ticketTypeId", e.target.value)
                      }
                    >
                      <option value="">Select ticket type</option>
                      {(event.ticketTypes || []).map((ticket) => (
                        <option key={ticket.id} value={ticket.id}>
                          {ticket.name} - €{ticket.price} ({ticket.available} available)
                        </option>
                      ))}
                    </select>

                    <input
                      className="input"
                      type="number"
                      min="1"
                      placeholder="Number of tickets"
                      value={bookingForm[event.id]?.numberOfTickets || ""}
                      onChange={(e) =>
                        handleBookingChange(event.id, "numberOfTickets", e.target.value)
                      }
                    />

                    <button className="button" onClick={() => handleBook(event)}>
                      Book
                    </button>
                  </div>
                </div>
              )}

              {event.status === "PUBLISHED" && !token && (
                <p style={{ marginTop: "12px", color: "#94a3b8" }}>
                  Login to book tickets
                </p>
              )}

            </div>
          ))}
        </div>
      )}
    </div>
  );
}