import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/axios";
import EventForm from "../components/EventForm";
import StatusMessage from "../components/StatusMessage";

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const role = localStorage.getItem("role");
  const userId = Number(localStorage.getItem("userId"));

  useEffect(() => {
    let isMounted = true;

    api.get(`/events/${id}`)
      .then((res) => {
        if (isMounted) {
          setEvent(res.data);
        }
      })
      .catch((err) => {
        console.error("LOAD EVENT FOR EDIT ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load event."
        });
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const canEdit = event && (role === "ADMIN" || event.organizer?.id === userId);

  const handleSubmit = async (payload) => {
    setMessage(null);

    if (!canEdit) {
      setMessage({ type: "error", text: "You can only edit events you organize." });
      return;
    }

    setSubmitting(true);

    try {
      await api.put(`/events/${id}`, payload);
      setMessage({ type: "success", text: "Event updated successfully. Redirecting..." });
      setTimeout(() => navigate("/my-events"), 700);
    } catch (err) {
      console.error("UPDATE EVENT ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to update event."
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!event) {
    return (
      <div className="card empty-state">
        <StatusMessage message={message} />
        {!message && "Loading event..."}
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="card empty-state">
        You can only edit events you organize.
      </div>
    );
  }

  return (
    <main className="form-page">
      <section className="form-page-heading">
        <p className="eyebrow">Organizer Workspace</p>
        <h2>Edit Event</h2>
        <p>Update event details, schedule, capacity, and ticket types. Fields marked with * are required.</p>
      </section>

      <Link className="button secondary page-back-link" to="/my-events">
        Back to My Events
      </Link>

      <EventForm
        key={event.id}
        initialEvent={event}
        message={message}
        submitLabel="Save Changes"
        submitting={submitting}
        onSubmit={handleSubmit}
      />
    </main>
  );
}
