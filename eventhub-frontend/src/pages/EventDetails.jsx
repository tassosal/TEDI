import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState(null);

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
          text: err.response?.data?.error || "Failed to load event."
        });
      });

    return () => {
      isMounted = false;
    };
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
