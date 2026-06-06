import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { Link } from "react-router-dom";
import StatusMessage from "../components/StatusMessage";

const categories = ["Music", "Sports", "Art", "Culture", "Movies", "Theatre", "Education", "Technology", "Food", "Other"];
const pageSize = 6;

export default function Events() {
  const [events, setEvents] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [bookingForm, setBookingForm] = useState({});
  const [message, setMessage] = useState(null);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({
    totalElements: 0,
    totalPages: 1
  });
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");

  const [filters, setFilters] = useState({
    query: "",
    location: "",
    category: "",
    status: "",
    startFrom: "",
    startTo: "",
    minPrice: "",
    maxPrice: "",
    sort: "soonest"
  });

  const loadEvents = useCallback(async () => {
    const params = {};

    if (filters.query.trim()) params.query = filters.query.trim();
    if (filters.location.trim()) params.location = filters.location.trim();
    if (filters.category) params.category = filters.category;
    if (filters.status) params.status = filters.status;
    if (filters.startFrom) params.startFrom = `${filters.startFrom}T00:00:00`;
    if (filters.startTo) params.startTo = `${filters.startTo}T23:59:59`;
    if (filters.minPrice !== "") params.minPrice = filters.minPrice;
    if (filters.maxPrice !== "") params.maxPrice = filters.maxPrice;
    params.page = page - 1;
    params.size = pageSize;

    try {
      const res = await api.get("/events/filter/page", { params });
      setEvents(res.data.content || []);
      setPageInfo({
        totalElements: Number(res.data.totalElements || 0),
        totalPages: Math.max(1, Number(res.data.totalPages || 1))
      });
    } catch (err) {
      if (err.response?.status !== 401 && err.response?.status !== 404) {
        console.error("EVENTS ERROR:", err);
        setMessage({ type: "error", text: "Failed to load events." });
        return;
      }

      try {
        const fallbackParams = { ...params };
        delete fallbackParams.page;
        delete fallbackParams.size;
        const fallbackRes = await api.get("/events/filter", { params: fallbackParams });
        const fallbackEvents = fallbackRes.data || [];
        setEvents(fallbackEvents);
        setPageInfo({
          totalElements: fallbackEvents.length,
          totalPages: 1
        });
      } catch (fallbackErr) {
        console.error("EVENTS FALLBACK ERROR:", fallbackErr);
        setMessage({ type: "error", text: "Failed to load events." });
      }
    }
  }, [filters, page]);

  useEffect(() => {
    const timeoutId = window.setTimeout(loadEvents, 250);
    return () => window.clearTimeout(timeoutId);
  }, [loadEvents]);

  useEffect(() => {
    if (!token || !userId) {
      return;
    }

    api.get(`/recommendations/${userId}`, { params: { limit: 4 } })
      .then((res) => setRecommendations(res.data))
      .catch((err) => {
        console.error("RECOMMENDATIONS ERROR:", err);
        setRecommendations([]);
      });
  }, [token, userId]);

  const handleBookingChange = (eventId, field, value) => {
    setBookingForm((prev) => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        [field]: value
      }
    }));
  };

  const handleBook = async (eventItem) => {
    setMessage(null);
    const form = bookingForm[eventItem.id] || {};

    const attendeeId = Number(localStorage.getItem("userId"));
    const ticketTypeId = Number(form.ticketTypeId);
    const numberOfTickets = Number(form.numberOfTickets);

    if (!attendeeId) {
      setMessage({ type: "error", text: "You must login before booking tickets." });
      return;
    }

    if (!ticketTypeId || !numberOfTickets) {
      setMessage({ type: "error", text: "Select a ticket type and number of tickets." });
      return;
    }

    const confirmed = window.confirm(
      `Confirm booking ${numberOfTickets} ${numberOfTickets === 1 ? "ticket" : "tickets"} for ${eventItem.title}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      const res = await api.post("/bookings", {
        attendeeId,
        eventId: eventItem.id,
        ticketTypeId,
        numberOfTickets
      });

      setMessage({
        type: "success",
        text: `Booking created successfully. Booking id: ${res.data.id}.`
      });
      loadEvents();
    } catch (err) {
      console.error("BOOKING ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to create booking."
      });
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      query: "",
      location: "",
      category: "",
      status: "",
      startFrom: "",
      startTo: "",
      minPrice: "",
      maxPrice: "",
      sort: "soonest"
    });
    setPage(1);
  };

  const getLowestPrice = (eventItem) => {
    const prices = (eventItem.ticketTypes || []).map((ticket) => Number(ticket.price));
    const validPrices = prices.filter((price) => Number.isFinite(price));
    return validPrices.length ? Math.min(...validPrices) : null;
  };

  const getAvailableTickets = (eventItem) =>
    (eventItem.ticketTypes || []).reduce((sum, ticket) => sum + Number(ticket.available || 0), 0);

  const filteredEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => {
        if (filters.sort === "price-low") {
          return (getLowestPrice(a) ?? Number.MAX_SAFE_INTEGER) - (getLowestPrice(b) ?? Number.MAX_SAFE_INTEGER);
        }
        if (filters.sort === "availability") {
          return getAvailableTickets(b) - getAvailableTickets(a);
        }
        return new Date(a.startDateTime || 0) - new Date(b.startDateTime || 0);
      });
  }, [events, filters]);

  const totalPages = pageInfo.totalPages;
  const visibleEvents = filteredEvents;
  const visibleRecommendations = token && userId ? recommendations : [];

  const formatDate = (value) => {
    if (!value) return "Date TBA";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  };

  const hasLongDescription = (description) => (description || "").length > 145;

  const escapeXml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    downloadFile(
      JSON.stringify(filteredEvents, null, 2),
      "eventhub-events.json",
      "application/json"
    );
    setMessage({ type: "success", text: "Filtered events exported as JSON." });
  };

  const exportXml = () => {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      "<events>",
      ...filteredEvents.map((event) => `  <event id="${escapeXml(event.id)}">
    <title>${escapeXml(event.title)}</title>
    <category>${escapeXml(event.category)}</category>
    <type>${escapeXml(event.eventType)}</type>
    <status>${escapeXml(event.status)}</status>
    <venue>${escapeXml(event.venue)}</venue>
    <city>${escapeXml(event.city)}</city>
    <country>${escapeXml(event.country)}</country>
    <startDateTime>${escapeXml(event.startDateTime)}</startDateTime>
    <endDateTime>${escapeXml(event.endDateTime)}</endDateTime>
    <capacity>${escapeXml(event.capacity)}</capacity>
    <availableTickets>${escapeXml(getAvailableTickets(event))}</availableTickets>
  </event>`),
      "</events>"
    ].join("\n");

    downloadFile(xml, "eventhub-events.xml", "application/xml");
    setMessage({ type: "success", text: "Filtered events exported as XML." });
  };

  return (
    <div className="events-page">
      <section className="events-heading">
        <p className="eyebrow">Explore events</p>
        <h2>Find your next booking.</h2>
        <p>
          Search published events, inspect ticket availability, and manage drafts
          from one focused workspace.
        </p>
      </section>

      <StatusMessage message={message} />

      {visibleRecommendations.length > 0 && (
        <section className="recommendation-panel">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">For you</p>
              <h3>Recommended Events</h3>
            </div>
            <span>Biased Matrix Factorization</span>
          </div>

          <div className="recommendation-grid">
            {visibleRecommendations.map(({ event, score, reason }) => (
              <article key={event.id} className="recommendation-card">
                <div>
                  <span className={`badge ${event.status?.toLowerCase() || "published"}`}>{event.status}</span>
                  <strong>{event.title}</strong>
                  <small>{event.category || "General"} · {event.city || "Location TBA"}</small>
                </div>
                <p>{reason}</p>
                <div className="recommendation-footer">
                  <span>Score {Number(score).toFixed(2)}</span>
                  <Link className="button secondary" to={`/events/${event.id}`}>
                    Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="card filters-panel">
        <div className="filter-grid enhanced">
          <input className="input" name="query" placeholder="Search title or description" value={filters.query} onChange={handleFilterChange} />
          <input className="input" name="location" placeholder="Location, city, venue, country" value={filters.location} onChange={handleFilterChange} />

          <select className="select" name="category" value={filters.category} onChange={handleFilterChange}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select className="select" name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          <input className="input" name="startFrom" type="date" value={filters.startFrom} onChange={handleFilterChange} />
          <input className="input" name="startTo" type="date" value={filters.startTo} onChange={handleFilterChange} />
          <input className="input" name="minPrice" type="number" min="0" step="0.01" placeholder="Min ticket price" value={filters.minPrice} onChange={handleFilterChange} />
          <input className="input" name="maxPrice" type="number" min="0" step="0.01" placeholder="Max ticket price" value={filters.maxPrice} onChange={handleFilterChange} />

          <select className="select" name="sort" value={filters.sort} onChange={handleFilterChange}>
            <option value="soonest">Soonest first</option>
            <option value="price-low">Lowest price</option>
            <option value="availability">Most available</option>
          </select>

          <button className="button secondary" onClick={handleClearFilters}>
            Clear
          </button>
        </div>

        <div className="results-toolbar">
          <span>{pageInfo.totalElements} events found</span>
          <div>
            <button className="button secondary" onClick={exportJson} disabled={filteredEvents.length === 0}>
              Export JSON
            </button>
            <button className="button secondary" onClick={exportXml} disabled={filteredEvents.length === 0}>
              Export XML
            </button>
          </div>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="card empty-state">No events found.</div>
      ) : (
        <>
          <div className="event-card-grid">
            {visibleEvents.map((event) => {
              const lowestPrice = getLowestPrice(event);
              const availableTickets = getAvailableTickets(event);

              return (
                <article key={event.id} className="event-card-v2">
                  <div className="event-card-top">
                    <span className={`badge ${event.status?.toLowerCase() || "draft"}`}>
                      {event.status}
                    </span>
                    <span className="event-price">
                      {lowestPrice === null ? "No price" : `From €${lowestPrice}`}
                    </span>
                  </div>

                  <div className="event-card-body">
                    <p className="event-category">{event.category || "General"}</p>
                    <h3>{event.title}</h3>
                    <div className="event-description-block">
                      <p className="event-description">
                        {event.description || "No description has been added for this event yet."}
                      </p>
                      {hasLongDescription(event.description) && (
                        <Link className="description-read-more" to={`/events/${event.id}`}>
                          Read more
                        </Link>
                      )}
                    </div>

                    <div className="event-facts">
                      <div><span>When</span><strong>{formatDate(event.startDateTime)}</strong></div>
                      <div><span>Where</span><strong>{event.city || "Location TBA"}</strong></div>
                      <div><span>Venue</span><strong>{event.venue}</strong></div>
                      <div><span>Available</span><strong>{availableTickets} / {event.capacity}</strong></div>
                    </div>
                  </div>

                  <div className="event-card-actions">
                    <Link className="button secondary" to={`/events/${event.id}`}>
                      Details
                    </Link>
                  </div>

                  {event.status === "PUBLISHED" && token && (
                    <div className="booking-panel">
                      <h4>Book tickets</h4>

                      <div className="booking-grid">
                        <select
                          className="select"
                          value={bookingForm[event.id]?.ticketTypeId || ""}
                          onChange={(e) => handleBookingChange(event.id, "ticketTypeId", e.target.value)}
                        >
                          <option value="">Ticket type</option>
                          {(event.ticketTypes || []).map((ticket) => (
                            <option key={ticket.id} value={ticket.id}>
                              {ticket.name} - €{ticket.price} ({ticket.available} available)
                            </option>
                          ))}
                        </select>

                        <input
                          className="input"
                          type="number"
                          min="1"
                          placeholder="Tickets"
                          value={bookingForm[event.id]?.numberOfTickets || ""}
                          onChange={(e) => handleBookingChange(event.id, "numberOfTickets", e.target.value)}
                        />

                        <button className="button" onClick={() => handleBook(event)}>
                          Book
                        </button>
                      </div>
                    </div>
                  )}

                  {event.status === "PUBLISHED" && !token && (
                    <p className="login-to-book">
                      <Link to="/login">Login to book tickets</Link>
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="pagination-bar">
            <button className="button secondary" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button className="button secondary" disabled={page === totalPages} onClick={() => setPage((current) => current + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
