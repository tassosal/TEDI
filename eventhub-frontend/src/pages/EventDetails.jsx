import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) => {
        console.error("EVENT DETAILS ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load event."
        });
      });
  }, [id]);

  if (!event) {
    return (
      <div className="card empty-state">
        <StatusMessage message={message} />
        {!message && "Loading event..."}
      </div>
    );
  }

  return (
    <div>
      <Link to="/events" className="button secondary">
        Back to Events
      </Link>
      <StatusMessage message={message} />

      <div className="card event-card" style={{ marginTop: "20px" }}>
        <h2>{event.title}</h2>

        <div className="event-meta">
          <div><strong>Category:</strong> {event.category}</div>
          <div><strong>Type:</strong> {event.eventType}</div>
          <div><strong>Venue:</strong> {event.venue}</div>
          <div><strong>Address:</strong> {event.address}</div>
          <div><strong>City:</strong> {event.city}</div>
          <div><strong>Country:</strong> {event.country}</div>
          <div><strong>Start:</strong> {event.startDateTime}</div>
          <div><strong>End:</strong> {event.endDateTime}</div>
          <div><strong>Capacity:</strong> {event.capacity}</div>
          <div><strong>Description:</strong> {event.description}</div>
          <div><strong>Organizer:</strong> {event.organizer?.username}</div>
        </div>

        <span
          className={`badge ${
            event.status?.toLowerCase() === "published" ? "published" : "draft"
          }`}
        >
          {event.status}
        </span>

        <h3 style={{ marginTop: "24px" }}>Ticket Types</h3>

        <div className="events-grid">
          {(event.ticketTypes || []).map((ticket) => (
            <div key={ticket.id} className="card">
              <h3>{ticket.name}</h3>
              <div className="event-meta">
                <div><strong>Price:</strong> €{ticket.price}</div>
                <div><strong>Quantity:</strong> {ticket.quantity}</div>
                <div><strong>Available:</strong> {ticket.available}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
