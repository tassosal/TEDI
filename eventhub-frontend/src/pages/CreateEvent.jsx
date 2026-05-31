import { useMemo, useState } from "react";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

const initialForm = {
  title: "",
  category: "",
  eventType: "",
  venue: "",
  address: "",
  city: "",
  country: "Greece",
  latitude: "",
  longitude: "",
  startDateTime: "",
  endDateTime: "",
  capacity: "",
  description: ""
};

const initialTicket = {
  name: "General",
  price: "",
  quantity: ""
};

export default function CreateEvent() {
  const [form, setForm] = useState(initialForm);
  const [ticketTypes, setTicketTypes] = useState([initialTicket]);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const role = localStorage.getItem("role");
  const organizerId = Number(localStorage.getItem("userId"));
  const canCreate = role === "ADMIN" || role === "ORGANIZER";

  const ticketTotal = useMemo(
    () => ticketTypes.reduce((sum, ticket) => sum + Number(ticket.quantity || 0), 0),
    [ticketTypes]
  );

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleTicketChange = (index, field, value) => {
    setTicketTypes((prev) =>
      prev.map((ticket, ticketIndex) =>
        ticketIndex === index ? { ...ticket, [field]: value } : ticket
      )
    );
  };

  const addTicketType = () => {
    setTicketTypes((prev) => [...prev, { name: "", price: "", quantity: "" }]);
  };

  const removeTicketType = (index) => {
    setTicketTypes((prev) => prev.filter((_, ticketIndex) => ticketIndex !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!canCreate || !organizerId) {
      setMessage({ type: "error", text: "Only approved admins and organizers can create events." });
      return;
    }

    if (new Date(form.endDateTime) <= new Date(form.startDateTime)) {
      setMessage({ type: "error", text: "End date/time must be after the start date/time." });
      return;
    }

    if (ticketTotal > Number(form.capacity)) {
      setMessage({ type: "error", text: "Ticket quantities cannot exceed event capacity." });
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/events", {
        ...form,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        capacity: Number(form.capacity),
        organizerId,
        ticketTypes: ticketTypes.map((ticket) => ({
          name: ticket.name,
          price: Number(ticket.price),
          quantity: Number(ticket.quantity)
        }))
      });

      setForm(initialForm);
      setTicketTypes([initialTicket]);
      setMessage({
        type: "success",
        text: "Event created as a draft. Publish it from the events page when it is ready."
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
        <p>Set up the event details, venue, schedule, and ticket availability in one place.</p>
      </section>

      <div className="card page-form-card">
        <StatusMessage message={message} />

        <form className="form-grid two-column-form" onSubmit={handleSubmit}>
          <div className="full-span section-header">
            <h3>Event Details</h3>
          </div>

          <input className="input" name="title" placeholder="Title" value={form.title} onChange={handleChange} required />
          <input className="input" name="category" placeholder="Category" value={form.category} onChange={handleChange} />
          <input className="input" name="eventType" placeholder="Event type" value={form.eventType} onChange={handleChange} required />
          <input className="input" name="venue" placeholder="Venue" value={form.venue} onChange={handleChange} required />
          <textarea className="textarea full-span" name="description" placeholder="Description" rows="4" value={form.description} onChange={handleChange} />

          <div className="full-span section-header">
            <h3>Location & Schedule</h3>
          </div>

          <input className="input full-span" name="address" placeholder="Address" value={form.address} onChange={handleChange} />
          <input className="input" name="city" placeholder="City" value={form.city} onChange={handleChange} />
          <input className="input" name="country" placeholder="Country" value={form.country} onChange={handleChange} />
          <input className="input" name="latitude" type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={handleChange} />
          <input className="input" name="longitude" type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={handleChange} />
          <input className="input" name="startDateTime" type="datetime-local" value={form.startDateTime} onChange={handleChange} required />
          <input className="input" name="endDateTime" type="datetime-local" value={form.endDateTime} onChange={handleChange} required />

          <div className="full-span section-header">
            <h3>Tickets</h3>
            <span>{ticketTotal} tickets configured</span>
          </div>

          <input className="input full-span" name="capacity" type="number" min="1" placeholder="Total capacity" value={form.capacity} onChange={handleChange} required />

          <div className="full-span ticket-list">
            {ticketTypes.map((ticket, index) => (
              <div className="ticket-row" key={index}>
                <input className="input" placeholder="Ticket name" value={ticket.name} onChange={(e) => handleTicketChange(index, "name", e.target.value)} required />
                <input className="input" type="number" min="0" step="0.01" placeholder="Price" value={ticket.price} onChange={(e) => handleTicketChange(index, "price", e.target.value)} required />
                <input className="input" type="number" min="1" placeholder="Quantity" value={ticket.quantity} onChange={(e) => handleTicketChange(index, "quantity", e.target.value)} required />
                {ticketTypes.length > 1 && (
                  <button className="button secondary" type="button" onClick={() => removeTicketType(index)}>
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button className="button secondary full-span" type="button" onClick={addTicketType}>
            Add Ticket Type
          </button>

          <button className="button full-span" type="submit" disabled={submitting}>
            {submitting ? "Creating event..." : "Create Draft Event"}
          </button>
        </form>
      </div>
    </main>
  );
}
