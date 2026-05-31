import { useEffect, useState } from "react";
import api from "../api/axios";
import { Link } from "react-router-dom";
import StatusMessage from "../components/StatusMessage";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [bookingForm, setBookingForm] = useState({});
  const [message, setMessage] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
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
      .catch((err) => {
        console.error("EVENTS ERROR:", err);
        setMessage({ type: "error", text: "Failed to load events." });
      });
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handlePublish = async (id) => {
    setMessage(null);

    try {
      const res = await api.put(`/events/${id}/publish`);
      setEvents((prev) => prev.map((event) => (event.id === id ? res.data : event)));
      setMessage({ type: "success", text: "Event published successfully." });
    } catch (err) {
      console.error("PUBLISH ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to publish event."
      });
    }
  };

  const handleCancel = async (id) => {
    setMessage(null);

    try {
      const res = await api.put(`/events/${id}/cancel`);
      setEvents((prev) => prev.map((event) => (event.id === id ? res.data : event)));
      setMessage({ type: "success", text: "Event cancelled." });
    } catch (err) {
      console.error("CANCEL ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to cancel event."
      });
    }
  };

  const handleDelete = async (id) => {
    setMessage(null);

    try {
      await api.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((event) => event.id !== id));
      setPendingDeleteId(null);
      setMessage({ type: "success", text: "Event deleted." });
    } catch (err) {
      console.error("DELETE ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to delete event."
      });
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
    setMessage(null);
    const form = bookingForm[eventItem.id] || {};

    const attendeeId = Number(localStorage.getItem("userId"));
    const ticketTypeId = Number(form.ticketTypeId);
    const numberOfTickets = Number(form.numberOfTickets);

    if (!attendeeId) {
      setMessage({ type: "error", text: "You must login before booking tickets." });
      return;
    }

    if (!ticketTypeId || !numberOfTickets) {
      setMessage({ type: "error", text: "Select a ticket type and number of tickets." });
      return;
    }

    try {
      const res = await api.post("/bookings", {
        attendeeId,
        eventId: eventItem.id,
        ticketTypeId,
        numberOfTickets
      });

      setMessage({
        type: "success",
        text: `Booking created successfully. Booking id: ${res.data.id}.`
      });
      loadEvents();
    } catch (err) {
      console.error("BOOKING ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to create booking."
      });
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async () => {
    setMessage(null);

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
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to filter events."
      });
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

  const getLowestPrice = (eventItem) => {
    const prices = (eventItem.ticketTypes || []).map((ticket) => Number(ticket.price));
    const validPrices = prices.filter((price) => Number.isFinite(price));
    return validPrices.length ? Math.min(...validPrices) : null;
  };

  const getAvailableTickets = (eventItem) =>
    (eventItem.ticketTypes || []).reduce((sum, ticket) => sum + Number(ticket.available || 0), 0);

  const formatDate = (value) => {
    if (!value) return "Date TBA";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  };

  return (
    <div className="events-page">
      <section className="events-heading">
        <p className="eyebrow">Explore events</p>
        <h2>Find your next booking.</h2>
        <p>
          Search published events, inspect ticket availability, and manage drafts
          from one focused workspace.
        </p>
      </section>

      <StatusMessage message={message} />

      <div className="card filters-panel">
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
        <div className="event-card-grid">
          {events.map((event) => {
            const lowestPrice = getLowestPrice(event);
            const availableTickets = getAvailableTickets(event);

            return (
              <article key={event.id} className="event-card-v2">
                <div className="event-card-top">
                  <span className={`badge ${event.status?.toLowerCase() || "draft"}`}>
                    {event.status}
                  </span>
                  <span className="event-price">
                    {lowestPrice === null ? "No price" : `From €${lowestPrice}`}
                  </span>
                </div>

                <div className="event-card-body">
                  <p className="event-category">{event.category || "General"}</p>
                  <h3>{event.title}</h3>
                  <p className="event-description">
                    {event.description || "No description has been added for this event yet."}
                  </p>

                  <div className="event-facts">
                    <div>
                      <span>When</span>
                      <strong>{formatDate(event.startDateTime)}</strong>
                    </div>
                    <div>
                      <span>Where</span>
                      <strong>{event.city || "Location TBA"}</strong>
                    </div>
                    <div>
                      <span>Venue</span>
                      <strong>{event.venue}</strong>
                    </div>
                    <div>
                      <span>Available</span>
                      <strong>{availableTickets} / {event.capacity}</strong>
                    </div>
                  </div>
                </div>

                <div className="event-card-actions">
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

                  {pendingDeleteId === event.id ? (
                    <div className="inline-confirm">
                      <span>Delete?</span>
                      <button className="button secondary" onClick={() => handleDelete(event.id)}>
                        Yes
                      </button>
                      <button className="button secondary" onClick={() => setPendingDeleteId(null)}>
                        No
                      </button>
                    </div>
                  ) : (
                    <button className="button secondary" onClick={() => setPendingDeleteId(event.id)}>
                      Delete
                    </button>
                  )}
                </div>

                {event.status === "PUBLISHED" && token && (
                  <div className="booking-panel">
                    <h4>Book tickets</h4>

                    <div className="booking-grid">
                      <select
                        className="select"
                        value={bookingForm[event.id]?.ticketTypeId || ""}
                        onChange={(e) =>
                          handleBookingChange(event.id, "ticketTypeId", e.target.value)
                        }
                      >
                        <option value="">Ticket type</option>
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
                        placeholder="Tickets"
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
                  <p className="login-to-book">
                    <Link to="/login">Login to book tickets</Link>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
