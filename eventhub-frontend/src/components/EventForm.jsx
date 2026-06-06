import { useMemo, useState } from "react";
import StatusMessage from "./StatusMessage";
import MapPicker from "./MapPicker";

const emptyForm = {
  title: "",
  category: "",
  eventType: "",
  venue: "",
  address: "",
  city: "",
  country: "Greece",
  startDateTime: "",
  durationHours: "",
  isMultiDay: false,
  durationDays: "",
  capacity: "",
  latitude: "",
  longitude: "",
  description: "",
  mediaText: ""
};

const emptyTicket = {
  name: "General",
  price: "",
  quantity: ""
};

const categories = [
  "Music",
  "Sports",
  "Art",
  "Culture",
  "Movies",
  "Theater",
  "Education",
  "Technology",
  "Food",
  "Business",
  "Other"
];

const formatLocalDateTime = (date) => {
  const pad = (value) => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("-") + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toInputDateTime = (value) => {
  if (!value) return "";
  return value.slice(0, 16);
};

const buildInitialForm = (event) => {
  if (!event) return emptyForm;

  const start = new Date(event.startDateTime);
  const end = new Date(event.endDateTime);
  const diffHours = Math.max((end - start) / (1000 * 60 * 60), 0);
  const isMultiDay = diffHours >= 24;

  return {
    title: event.title || "",
    category: event.category || "",
    eventType: event.eventType || "",
    venue: event.venue || "",
    address: event.address || "",
    city: event.city || "",
    country: event.country || "Greece",
    startDateTime: toInputDateTime(event.startDateTime),
    durationHours: isMultiDay ? "" : String(diffHours || ""),
    isMultiDay,
    durationDays: isMultiDay ? String(Math.max(Math.ceil(diffHours / 24), 1)) : "",
    capacity: event.capacity ? String(event.capacity) : "",
    latitude: event.latitude ?? "",
    longitude: event.longitude ?? "",
    description: event.description || "",
    mediaText: (event.media || []).join("\n")
  };
};

const buildInitialTickets = (event) => {
  if (!event?.ticketTypes?.length) return [emptyTicket];

  return event.ticketTypes.map((ticket) => ({
    name: ticket.name || "",
    price: ticket.price ? String(ticket.price) : "",
    quantity: ticket.quantity ? String(ticket.quantity) : ""
  }));
};

export default function EventForm({
  initialEvent,
  message,
  submitLabel,
  submitting,
  onSubmit
}) {
  const [form, setForm] = useState(() => buildInitialForm(initialEvent));
  const [ticketTypes, setTicketTypes] = useState(() => buildInitialTickets(initialEvent));
  const [localMessage, setLocalMessage] = useState(null);

  const ticketTotal = useMemo(
    () => ticketTypes.reduce((sum, ticket) => sum + Number(ticket.quantity || 0), 0),
    [ticketTypes]
  );

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const handleTicketChange = (index, field, value) => {
    setTicketTypes((prev) =>
      prev.map((ticket, ticketIndex) =>
        ticketIndex === index ? { ...ticket, [field]: value } : ticket
      )
    );
  };

  const handleMapChange = ({ lat, lng }) => {
    setForm((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }));
  };

  const addTicketType = () => {
    setTicketTypes((prev) => [...prev, { name: "", price: "", quantity: "" }]);
  };

  const removeTicketType = (index) => {
    setTicketTypes((prev) => prev.filter((_, ticketIndex) => ticketIndex !== index));
  };

  const reset = () => {
    setForm(emptyForm);
    setTicketTypes([emptyTicket]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalMessage(null);

    if (!form.category) {
      setLocalMessage({ type: "error", text: "Select an event category." });
      return;
    }

    if (form.isMultiDay && Number(form.durationDays) < 1) {
      setLocalMessage({ type: "error", text: "Set how many days the multi-day event lasts." });
      return;
    }

    if (!form.isMultiDay && Number(form.durationHours) <= 0) {
      setLocalMessage({ type: "error", text: "Set the event duration in hours." });
      return;
    }

    if (ticketTotal > Number(form.capacity)) {
      setLocalMessage({ type: "error", text: "Ticket quantities cannot exceed event capacity." });
      return;
    }

    const startDate = new Date(form.startDateTime);
    const endDate = new Date(startDate);

    if (form.isMultiDay) {
      endDate.setDate(endDate.getDate() + Number(form.durationDays));
    } else {
      endDate.setMinutes(endDate.getMinutes() + Number(form.durationHours) * 60);
    }

    await onSubmit({
      title: form.title,
      category: form.category,
      eventType: form.eventType,
      venue: form.venue,
      address: form.address,
      city: form.city,
      country: form.country,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
      startDateTime: form.startDateTime,
      endDateTime: formatLocalDateTime(endDate),
      capacity: Number(form.capacity),
      description: form.description,
      media: form.mediaText
        .split(/\n|,/)
        .map((value) => value.trim())
        .filter(Boolean),
      ticketTypes: ticketTypes.map((ticket) => ({
        name: ticket.name,
        price: Number(ticket.price),
        quantity: Number(ticket.quantity)
      }))
    }, reset);
  };

  return (
    <div className="card page-form-card">
      <StatusMessage message={message || localMessage} />

      <form className="form-grid two-column-form" onSubmit={handleSubmit}>
        <div className="full-span section-header">
          <h3>Event Details</h3>
        </div>

        <label className="field">
          <span>Title *</span>
          <input className="input" name="title" placeholder="e.g. Athens Jazz Night" value={form.title} onChange={handleChange} required />
        </label>

        <label className="field">
          <span>Category *</span>
          <select className="select" name="category" value={form.category} onChange={handleChange} required>
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Event type *</span>
          <input className="input" name="eventType" placeholder="e.g. Concert, seminar, screening" value={form.eventType} onChange={handleChange} required />
        </label>

        <label className="field">
          <span>Venue *</span>
          <input className="input" name="venue" placeholder="Venue name" value={form.venue} onChange={handleChange} required />
        </label>

        <label className="field full-span">
          <span>Description</span>
          <textarea className="textarea" name="description" placeholder="Describe what attendees should expect" rows="4" value={form.description} onChange={handleChange} />
        </label>

        <label className="field full-span">
          <span>Photos</span>
          <textarea className="textarea" name="mediaText" placeholder="Add one photo URL or filename per line" rows="3" value={form.mediaText} onChange={handleChange} />
        </label>

        <div className="full-span section-header">
          <h3>Location & Schedule</h3>
        </div>

        <label className="field full-span">
          <span>Address</span>
          <input className="input" name="address" placeholder="Street address" value={form.address} onChange={handleChange} />
        </label>

        <label className="field">
          <span>City</span>
          <input className="input" name="city" placeholder="City" value={form.city} onChange={handleChange} />
        </label>

        <label className="field">
          <span>Country</span>
          <input className="input" name="country" placeholder="Country" value={form.country} onChange={handleChange} />
        </label>

        <div className="field full-span">
          <span>Event map pin</span>
          <MapPicker latitude={form.latitude} longitude={form.longitude} onChange={handleMapChange} />
        </div>

        <label className="field">
          <span>Start date/time *</span>
          <input className="input" name="startDateTime" type="datetime-local" value={form.startDateTime} onChange={handleChange} required />
        </label>

        <label className="field">
          <span>Duration in hours *</span>
          <input className="input" name="durationHours" type="number" min="0.5" step="0.5" placeholder="e.g. 2.5" value={form.durationHours} onChange={handleChange} required={!form.isMultiDay} disabled={form.isMultiDay} />
        </label>

        <label className="toggle-field full-span">
          <input name="isMultiDay" type="checkbox" checked={form.isMultiDay} onChange={handleChange} />
          <span>Multi-day event</span>
        </label>

        {form.isMultiDay && (
          <label className="field full-span">
            <span>Duration in days *</span>
            <input className="input" name="durationDays" type="number" min="1" placeholder="How many days?" value={form.durationDays} onChange={handleChange} required />
          </label>
        )}

        <div className="full-span section-header">
          <h3>Tickets</h3>
          <span>{ticketTotal} tickets configured</span>
        </div>

        <label className="field full-span">
          <span>Total capacity *</span>
          <input className="input" name="capacity" type="number" min="1" placeholder="Maximum attendees" value={form.capacity} onChange={handleChange} required />
        </label>

        <div className="full-span ticket-list">
          {ticketTypes.map((ticket, index) => (
            <div className="ticket-row" key={index}>
              <label className="field">
                <span>Ticket name *</span>
                <input className="input" placeholder="General" value={ticket.name} onChange={(e) => handleTicketChange(index, "name", e.target.value)} required />
              </label>
              <label className="field">
                <span>Price *</span>
                <input className="input" type="number" min="0" step="0.01" placeholder="20.00" value={ticket.price} onChange={(e) => handleTicketChange(index, "price", e.target.value)} required />
              </label>
              <label className="field">
                <span>Quantity *</span>
                <input className="input" type="number" min="1" placeholder="100" value={ticket.quantity} onChange={(e) => handleTicketChange(index, "quantity", e.target.value)} required />
              </label>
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
          {submitting ? "Saving..." : submitLabel}
        </button>
      </form>
    </div>
  );
}
