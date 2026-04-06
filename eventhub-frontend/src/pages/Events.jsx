import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Events() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.get("/events")
      .then((res) => setEvents(res.data))
      .catch((err) => console.error("EVENTS ERROR:", err));
  }, []);

  return (
    <div>
      <h2 className="page-title">Events</h2>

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
                className={`badge ${event.status?.toLowerCase() === "published" ? "published" : "draft"}`}
              >
                {event.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}