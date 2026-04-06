import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Events() {
  const [events, setEvents] = useState([]);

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

      setEvents((prev) =>
        prev.map((event) => (event.id === id ? res.data : event))
      );

      alert("Event published successfully");
    } catch (err) {
      console.error("PUBLISH ERROR:", err);
      alert(err.response?.data?.error || "Failed to publish event");
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await api.put(`/events/${id}/cancel`);

      setEvents((prev) =>
        prev.map((event) => (event.id === id ? res.data : event))
      );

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
                className={`badge ${
                  event.status?.toLowerCase() === "published"
                    ? "published"
                    : event.status?.toLowerCase() === "cancelled"
                    ? "draft"
                    : "draft"
                }`}
              >
                {event.status}
              </span>

              <div className="actions">
                {/* Publish only if draft */}
                {event.status === "DRAFT" && (
                  <button
                    className="button"
                    onClick={() => handlePublish(event.id)}
                  >
                    Publish
                  </button>
                )}

                {/* Cancel only if published */}
                {event.status === "PUBLISHED" && (
                  <button
                    className="button secondary"
                    onClick={() => handleCancel(event.id)}
                  >
                    Cancel
                  </button>
                )}

                {/* Delete always */}
                <button
                  className="button secondary"
                  onClick={() => handleDelete(event.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}