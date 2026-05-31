import { useState } from "react";
import api from "../api/axios";
import EventForm from "../components/EventForm";

export default function CreateEvent() {
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const role = localStorage.getItem("role");
  const organizerId = Number(localStorage.getItem("userId"));
  const canCreate = role === "ADMIN" || role === "ORGANIZER";

  const handleSubmit = async (payload, reset) => {
    setMessage(null);

    if (!canCreate || !organizerId) {
      setMessage({ type: "error", text: "Only approved admins and organizers can create events." });
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/events", {
        ...payload,
        organizerId
      });

      reset();
      setMessage({
        type: "success",
        text: "Event created as a draft. Publish it from My Events when it is ready."
      });
    } catch (err) {
      console.error("CREATE EVENT ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to create event."
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!canCreate) {
    return (
      <div className="card empty-state">
        Only approved admins and organizers can create events.
      </div>
    );
  }

  return (
    <main className="form-page">
      <section className="form-page-heading">
        <p className="eyebrow">Organizer Workspace</p>
        <h2>Create Event</h2>
        <p>Set up the event details, venue, schedule, and ticket availability in one place. Fields marked with * are required.</p>
      </section>

      <EventForm
        message={message}
        submitLabel="Create Draft Event"
        submitting={submitting}
        onSubmit={handleSubmit}
      />
    </main>
  );
}
