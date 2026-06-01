import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

const formatDate = (value) => {
  if (!value) return "Date TBA";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
};

export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [bookingsByEvent, setBookingsByEvent] = useState({});
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [message, setMessage] = useState(null);

  const role = localStorage.getItem("role");
  const userId = Number(localStorage.getItem("userId"));
  const canManage = role === "ADMIN" || role === "ORGANIZER";

  useEffect(() => {
    if (!canManage) {
      return;
    }

    let isMounted = true;

    api.get("/events")
      .then((res) => {
        if (!isMounted) return;

        const managedEvents = role === "ADMIN"
          ? res.data
          : res.data.filter((event) => event.organizer?.id === userId);
        setEvents(managedEvents);
      })
      .catch((err) => {
        console.error("LOAD MY EVENTS ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load your events."
        });
      });

    return () => {
      isMounted = false;
    };
  }, [canManage, role, userId]);

  const loadBookings = async (eventId) => {
    setExpandedEventId((currentId) => currentId === eventId ? null : eventId);

    if (bookingsByEvent[eventId]) {
      return;
    }

    try {
      const res = await api.get(`/bookings/event/${eventId}`);
      setBookingsByEvent((prev) => ({
        ...prev,
        [eventId]: res.data
      }));
    } catch (err) {
      console.error("LOAD EVENT BOOKINGS ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to load bookings for this event."
      });
    }
  };

  const handlePublish = async (eventId) => {
    setMessage(null);

    try {
      const res = await api.put(`/events/${eventId}/publish`);
      setEvents((prev) => prev.map((event) => event.id === eventId ? res.data : event));
      setMessage({ type: "success", text: "Event published." });
    } catch (err) {
      console.error("PUBLISH MY EVENT ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to publish event."
      });
    }
  };

  const handleCancel = async (eventId) => {
    setMessage(null);

    try {
      const res = await api.put(`/events/${eventId}/cancel`);
      setEvents((prev) => prev.map((event) => event.id === eventId ? res.data : event));
      setMessage({ type: "success", text: "Event cancelled. Booked attendees were notified by message." });
    } catch (err) {
      console.error("CANCEL MY EVENT ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to cancel event."
      });
    }
  };

  const handleDelete = async (eventId) => {
    setMessage(null);

    try {
      await api.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((event) => event.id !== eventId));
      setPendingDeleteId(null);
      setMessage({ type: "success", text: "Event deleted." });
    } catch (err) {
      console.error("DELETE MY EVENT ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to delete event."
      });
    }
  };

  if (!canManage) {
    return (
      <div className="card empty-state">
        Only admins and organizers can manage events.
      </div>
    );
  }

  return (
    <main className="events-page">
      <section className="events-heading">
        <p className="eyebrow">Organizer Workspace</p>
        <h2>My Events</h2>
        <p>Manage your drafts, inspect bookings, publish events, or cancel them when plans change.</p>
      </section>

      <StatusMessage message={message} />

      {events.length === 0 ? (
        <div className="card empty-state">
          No managed events found. <Link to="/create">Create your first event</Link>
        </div>
      ) : (
        <div className="management-list">
          {events.map((event) => {
            const bookings = bookingsByEvent[event.id] || [];

            return (
              <article className="card management-card" key={event.id}>
                <div className="management-card-header">
                  <div>
                    <p className="eyebrow">{event.category || "General"}</p>
                    <h3>{event.title}</h3>
                    <p>{event.venue} · {event.city || "Location TBA"} · {formatDate(event.startDateTime)}</p>
                  </div>
                  <span className={`badge ${event.status?.toLowerCase() || "draft"}`}>
                    {event.status}
                  </span>
                </div>

                <div className="event-facts">
                  <div><span>Capacity</span><strong>{event.capacity}</strong></div>
                  <div><span>Organizer</span><strong>{event.organizer?.username}</strong></div>
                  <div><span>Tickets</span><strong>{event.ticketTypes?.length || 0} types</strong></div>
                  <div><span>End</span><strong>{formatDate(event.endDateTime)}</strong></div>
                </div>

                <div className="event-card-actions">
                  <Link className="button secondary" to={`/events/${event.id}`}>
                    Details
                  </Link>
                  <Link className="button secondary" to={`/events/${event.id}/edit`}>
                    Edit
                  </Link>
                  <button className="button secondary" onClick={() => loadBookings(event.id)}>
                    {expandedEventId === event.id ? "Hide Bookings" : "View Bookings"}
                  </button>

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
                      <button className="button secondary" onClick={() => handleDelete(event.id)}>Yes</button>
                      <button className="button secondary" onClick={() => setPendingDeleteId(null)}>No</button>
                    </div>
                  ) : (
                    <button className="button secondary" onClick={() => setPendingDeleteId(event.id)}>
                      Delete
                    </button>
                  )}
                </div>

                {expandedEventId === event.id && (
                  <div className="booking-table">
                    <h4>Bookings</h4>
                    {bookings.length === 0 ? (
                      <p>No bookings for this event yet.</p>
                    ) : (
                      <div className="booking-rows">
                        {bookings.map((booking) => (
                          <div className="booking-row" key={booking.id}>
                            <span>#{booking.id}</span>
                            <strong>{booking.attendee?.username}</strong>
                            <span>{booking.ticketType?.name}</span>
                            <span>{booking.numberOfTickets} tickets</span>
                            <span>€{booking.totalCost}</span>
                            <span>{booking.bookingStatus}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
