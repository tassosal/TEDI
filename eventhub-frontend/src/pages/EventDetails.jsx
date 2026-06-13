import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api, { getApiErrorMessage } from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    ticketTypeId: "",
    numberOfTickets: "1"
  });
  const [myBookings, setMyBookings] = useState([]);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  useEffect(() => {
    let isMounted = true;

    api.get(`/events/${id}`)
      .then((res) => {
        if (isMounted) {
          setEvent(res.data);
        }
      })
      .catch((err) => {
        console.error("EVENT DETAILS ERROR:", err);
        setMessage({
          type: "error",
          text: getApiErrorMessage(err, "Failed to load event.")
        });
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const loadMyBookings = useCallback(async (isMounted = () => true) => {
    const attendeeId = Number(localStorage.getItem("userId"));
    const role = localStorage.getItem("role");

    if (!attendeeId || role !== "ATTENDEE") {
      return;
    }

    try {
      const res = await api.get(`/bookings/my/${attendeeId}`);
      if (isMounted()) {
        setMyBookings(res.data);
      }
    } catch (err) {
      console.error("LOAD DETAIL BOOKINGS ERROR:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const attendeeId = Number(localStorage.getItem("userId"));
    const role = localStorage.getItem("role");

    if (!attendeeId || role !== "ATTENDEE") {
      return () => {
        isMounted = false;
      };
    }

    const loadInitialBookings = async () => {
      try {
        const res = await api.get(`/bookings/my/${attendeeId}`);
        if (isMounted) {
          setMyBookings(res.data);
        }
      } catch (err) {
        console.error("LOAD DETAIL BOOKINGS ERROR:", err);
      }
    };

    loadInitialBookings();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    const userId = Number(localStorage.getItem("userId"));

    if (!userId || !id) {
      return;
    }

    api.post("/recommendations/visits", {
      userId,
      eventId: Number(id)
    }).catch((err) => {
      console.error("RECORD EVENT VISIT ERROR:", err);
    });
  }, [id]);

  const locationText = useMemo(() => {
    if (!event) return "";
    return [event.venue, event.address, event.city, event.country].filter(Boolean).join(", ");
  }, [event]);

  const hasCoordinates = Number.isFinite(Number(event?.latitude)) && Number.isFinite(Number(event?.longitude));
  const latitude = hasCoordinates ? Number(event.latitude) : null;
  const longitude = hasCoordinates ? Number(event.longitude) : null;

  const mapUrl = hasCoordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.01}%2C${latitude - 0.006}%2C${longitude + 0.01}%2C${latitude + 0.006}&layer=mapnik&marker=${latitude}%2C${longitude}`
    : locationText
      ? `https://www.openstreetmap.org/export/embed.html?bbox=23.55%2C37.86%2C24.03%2C38.12&layer=mapnik&query=${encodeURIComponent(locationText)}`
      : "";

  const externalMapUrl = hasCoordinates
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
    : locationText
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(locationText)}`
      : "https://www.openstreetmap.org";

  const formatDate = (value) => {
    if (!value) return "TBA";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "full",
      timeStyle: "short"
    }).format(new Date(value));
  };

  const formatShortDate = (value) => {
    if (!value) return "TBA";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  };

  const getDuration = () => {
    if (!event?.startDateTime || !event?.endDateTime) return "TBA";

    const start = new Date(event.startDateTime);
    const end = new Date(event.endDateTime);
    const diffMs = end.getTime() - start.getTime();

    if (!Number.isFinite(diffMs) || diffMs <= 0) return "TBA";

    const hours = Math.round(diffMs / (1000 * 60 * 60));
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;

    const days = Math.ceil(hours / 24);
    return `${days} day${days === 1 ? "" : "s"}`;
  };

  const getAvailableTickets = () =>
    (event?.ticketTypes || []).reduce((sum, ticket) => sum + Number(ticket.available || 0), 0);

  const getLowestPrice = () => {
    const prices = (event?.ticketTypes || []).map((ticket) => Number(ticket.price));
    const validPrices = prices.filter((price) => Number.isFinite(price));
    return validPrices.length ? Math.min(...validPrices) : null;
  };

  const handleBookingChange = (e) => {
    setBookingForm({
      ...bookingForm,
      [e.target.name]: e.target.value
    });
  };

  const reloadEvent = async () => {
    const res = await api.get(`/events/${id}`);
    setEvent(res.data);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setMessage(null);

    const attendeeId = Number(localStorage.getItem("userId"));
    const role = localStorage.getItem("role");
    const ticketTypeId = Number(bookingForm.ticketTypeId);
    const numberOfTickets = Number(bookingForm.numberOfTickets);
    const selectedTicket = event.ticketTypes?.find((ticket) => ticket.id === ticketTypeId);

    if (!attendeeId) {
      setMessage({ type: "error", text: "Login before booking tickets." });
      return;
    }

    if (role !== "ATTENDEE" && role !== "ADMIN") {
      setMessage({ type: "error", text: "Only attendees can book tickets." });
      return;
    }

    if (!ticketTypeId || !numberOfTickets || numberOfTickets < 1) {
      setMessage({ type: "error", text: "Select a ticket type and ticket quantity." });
      return;
    }

    if (selectedTicket && numberOfTickets > Number(selectedTicket.available || 0)) {
      setMessage({ type: "error", text: "Not enough tickets are available for that ticket type." });
      return;
    }

    const confirmed = window.confirm(
      `Confirm booking ${numberOfTickets} ${numberOfTickets === 1 ? "ticket" : "tickets"} for ${event.title}?`
    );

    if (!confirmed) {
      return;
    }

    setSubmittingBooking(true);

    try {
      const res = await api.post("/bookings", {
        attendeeId,
        eventId: event.id,
        ticketTypeId,
        numberOfTickets
      });

      setBookingForm({
        ticketTypeId: "",
        numberOfTickets: "1"
      });
      setMessage({ type: "success", text: `Booking confirmed. Booking id: ${res.data.id}.` });
      await reloadEvent();
      await loadMyBookings();
    } catch (err) {
      console.error("DETAIL BOOKING ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to create booking.")
      });
    } finally {
      setSubmittingBooking(false);
    }
  };

  if (!event) {
    return (
      <main className="events-page">
        <div className="card empty-state">
          <StatusMessage message={message} />
          {!message && "Loading event..."}
        </div>
      </main>
    );
  }

  const lowestPrice = getLowestPrice();
  const availableTickets = getAvailableTickets();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const canBook = event.status === "PUBLISHED" && (role === "ATTENDEE" || role === "ADMIN");
  const media = event.media || [];
  const hasBookingForEvent = myBookings.some((booking) =>
    booking.event?.id === event.id && booking.bookingStatus !== "CANCELLED"
  );
  const messageOrganizerLink = `/messages?eventId=${event.id}&subject=${encodeURIComponent(`Question about ${event.title}`)}`;

  return (
    <main className="event-detail-page">
      <Link to="/events" className="button secondary page-back-link">
        Back to Events
      </Link>

      <StatusMessage message={message} />

      <section className="event-detail-hero">
        <div>
          <div className="event-detail-kicker">
            <span className={`badge ${event.status?.toLowerCase() || "draft"}`}>
              {event.status}
            </span>
            <span>{event.category || "General"}</span>
          </div>

          <h1>{event.title}</h1>
          <p>{event.description || "No description has been added for this event yet."}</p>
        </div>

        <aside className="event-detail-summary">
          <span>Tickets from</span>
          <strong>{lowestPrice === null ? "No price" : `€${lowestPrice}`}</strong>
          <small>{availableTickets} of {event.capacity} tickets available</small>
        </aside>
      </section>

      <section className="card detail-section event-action-band">
        <div>
          <p className="eyebrow">Reservations</p>
          <h2>Book tickets</h2>
          {hasBookingForEvent ? (
            <p>You have an active booking for this event, so you can message the organizer.</p>
          ) : (
            <p>Select a ticket type and confirm your reservation. After booking, messaging opens for this event.</p>
          )}
        </div>

        <div className="event-action-controls">
          {event.status !== "PUBLISHED" && (
            <p>Bookings are available only after this event is published.</p>
          )}

          {event.status === "PUBLISHED" && !token && (
            <p><Link to="/login">Login</Link> to book tickets for this event.</p>
          )}

          {event.status === "PUBLISHED" && token && !canBook && (
            <p>Only attendees can book tickets for this event.</p>
          )}

          {canBook && (
            <form className="detail-booking-form" onSubmit={handleBook}>
              <label className="field">
                <span>Ticket type</span>
                <select className="select" name="ticketTypeId" value={bookingForm.ticketTypeId} onChange={handleBookingChange} required>
                  <option value="">Select ticket</option>
                  {(event.ticketTypes || []).map((ticket) => (
                    <option key={ticket.id} value={ticket.id} disabled={Number(ticket.available || 0) === 0}>
                      {ticket.name} - €{ticket.price} ({ticket.available} available)
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Tickets</span>
                <input
                  className="input"
                  name="numberOfTickets"
                  type="number"
                  min="1"
                  value={bookingForm.numberOfTickets}
                  onChange={handleBookingChange}
                  required
                />
              </label>

              <button className="button" type="submit" disabled={submittingBooking || availableTickets === 0}>
                {availableTickets === 0 ? "Sold out" : submittingBooking ? "Booking..." : "Book Tickets"}
              </button>
            </form>
          )}

          {hasBookingForEvent && (
            <Link className="button secondary message-organizer-button" to={messageOrganizerLink}>
              Message organizer
            </Link>
          )}
        </div>
      </section>

      <section className="event-detail-grid">
        <div className="event-detail-main">
          <div className="detail-grid event-detail-facts">
            <div><span>Starts</span><strong>{formatDate(event.startDateTime)}</strong></div>
            <div><span>Ends</span><strong>{formatShortDate(event.endDateTime)}</strong></div>
            <div><span>Duration</span><strong>{getDuration()}</strong></div>
            <div><span>Type</span><strong>{event.eventType || "Not specified"}</strong></div>
            <div><span>Venue</span><strong>{event.venue || "Venue TBA"}</strong></div>
            <div><span>City</span><strong>{event.city || "City TBA"}</strong></div>
            <div><span>Country</span><strong>{event.country || "Country TBA"}</strong></div>
            <div><span>Organizer</span><strong>{event.organizer?.username || "Unknown"}</strong></div>
          </div>

          <section className="card detail-section">
            <div className="section-heading-row">
              <div>
                <p className="eyebrow">Ticket types</p>
                <h2>Availability</h2>
              </div>
              <span>{event.ticketTypes?.length || 0} types</span>
            </div>

            <div className="ticket-card-grid">
              {(event.ticketTypes || []).map((ticket) => (
                <article key={ticket.id} className="ticket-card">
                  <div>
                    <h3>{ticket.name}</h3>
                    <span>€{ticket.price}</span>
                  </div>
                  <div className="ticket-meter">
                    <span style={{ width: `${Math.min(100, (Number(ticket.available || 0) / Number(ticket.quantity || 1)) * 100)}%` }} />
                  </div>
                  <small>{ticket.available} / {ticket.quantity} available</small>
                </article>
              ))}
            </div>
          </section>

          {media.length > 0 && (
            <section className="card detail-section">
              <div className="section-heading-row">
                <div>
                  <p className="eyebrow">Media</p>
                  <h2>Photos</h2>
                </div>
                <span>{media.length} items</span>
              </div>

              <div className="event-media-grid">
                {media.map((photo) => (
                  <a key={photo} href={photo} target="_blank" rel="noreferrer">
                    {/^https?:\/\//i.test(photo) || photo.startsWith("/") ? (
                      <img src={photo} alt={`${event.title} media`} loading="lazy" />
                    ) : (
                      <span>{photo}</span>
                    )}
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="event-detail-side">
          <section className="card detail-section">
            <p className="eyebrow">Location</p>
            <h2>{event.venue || "Venue TBA"}</h2>
            <p>{locationText || "Location details will appear here once the organizer adds them."}</p>
            {hasCoordinates && (
              <p className="map-coordinate-readout">
                Exact pin: {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </p>
            )}

            <div className="map-frame">
              {mapUrl ? (
                <iframe
                  title={`Map for ${event.title}`}
                  src={mapUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div>No map location available.</div>
              )}
            </div>

            <a className="button secondary" href={externalMapUrl} target="_blank" rel="noreferrer">
              Open Map
            </a>
          </section>

          <section className="card detail-section">
            <p className="eyebrow">Organizer</p>
            <h2>{event.organizer?.username || "Unknown organizer"}</h2>
            <p>{event.organizer?.email || "Organizer contact is not available."}</p>
          </section>
        </aside>
      </section>
    </main>
  );
}
