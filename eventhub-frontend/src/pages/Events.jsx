import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Events() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.get("/events")
      .then((res) => {
        console.log("EVENTS RESPONSE:", res);
        console.log("EVENTS DATA:", res.data);
        setEvents(res.data);
      })
      .catch((err) => {
        console.error("EVENTS ERROR:", err);
      });
  }, []);

  return (
    <div>
      <h2>Events</h2>

      {events.length === 0 ? (
        <p>No events found.</p>
      ) : (
        events.map((event) => (
          <div
            key={event.id}
            style={{
              border: "1px solid #ccc",
              padding: "12px",
              marginBottom: "12px",
              borderRadius: "8px"
            }}
          >
            <h3>{event.title}</h3>
            <p><strong>Category:</strong> {event.category}</p>
            <p><strong>Type:</strong> {event.eventType}</p>
            <p><strong>Venue:</strong> {event.venue}</p>
            <p><strong>City:</strong> {event.city}</p>
            <p><strong>Status:</strong> {event.status}</p>
          </div>
        ))
      )}
    </div>
  );
}