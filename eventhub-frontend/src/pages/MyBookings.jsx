import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const userId = localStorage.getItem("userId");

  useEffect(() => {
    if (!userId) {
      return;
    }

    let isMounted = true;

    api.get(`/bookings/my/${userId}`)
      .then((res) => {
        if (isMounted) {
          setBookings(res.data);
        }
      })
      .catch((err) => {
        console.error("LOAD BOOKINGS ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load bookings."
        });
      });

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "ALL") return bookings;
    return bookings.filter((booking) => booking.bookingStatus === statusFilter);
  }, [bookings, statusFilter]);

  const totals = useMemo(() => ({
    active: bookings.filter((booking) => booking.bookingStatus !== "CANCELLED").length,
    cancelled: bookings.filter((booking) => booking.bookingStatus === "CANCELLED").length,
    spent: bookings
      .filter((booking) => booking.bookingStatus !== "CANCELLED")
      .reduce((sum, booking) => sum + Number(booking.totalCost || 0), 0)
  }), [bookings]);

  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await api.put(`/bookings/${bookingId}/cancel`);

      setBookings((prev) =>
        prev.map((booking) => booking.id === bookingId ? res.data : booking)
      );

      setMessage({ type: "success", text: "Booking cancelled." });
    } catch (err) {
      console.error("CANCEL BOOKING ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to cancel booking."
      });
    }
  };

  const formatDate = (value) => {
    if (!value) return "TBA";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  };

  const buildMessageLink = (booking) => {
    const organizer = booking.event?.organizer;
    const params = new URLSearchParams();

    if (organizer?.id) {
      params.set("to", organizer.id);
    }
    if (booking.event?.id) {
      params.set("eventId", booking.event.id);
    }
    params.set("subject", `Question about ${booking.event?.title || "your event"}`);

    return `/messages?${params.toString()}`;
  };

  return (
    <main className="bookings-page">
      <section className="events-heading">
        <p className="eyebrow">Attendee Workspace</p>
        <h2>My bookings.</h2>
        <p>Review reservations, track ticket details, and cancel bookings when plans change.</p>
      </section>

      <StatusMessage message={message} />

      {!userId ? (
        <div className="card empty-state">Please login first.</div>
      ) : (
        <>
          <section className="booking-summary-grid">
            <div className="card summary-card">
              <span>Active bookings</span>
              <strong>{totals.active}</strong>
            </div>
            <div className="card summary-card">
              <span>Cancelled</span>
              <strong>{totals.cancelled}</strong>
            </div>
            <div className="card summary-card">
              <span>Reserved value</span>
              <strong>€{totals.spent.toFixed(2)}</strong>
            </div>
          </section>

          <div className="segmented-control">
            <button className={statusFilter === "ALL" ? "active" : ""} onClick={() => setStatusFilter("ALL")}>
              All
            </button>
            <button className={statusFilter === "CONFIRMED" ? "active" : ""} onClick={() => setStatusFilter("CONFIRMED")}>
              Confirmed
            </button>
            <button className={statusFilter === "CANCELLED" ? "active" : ""} onClick={() => setStatusFilter("CANCELLED")}>
              Cancelled
            </button>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="card empty-state">No bookings found.</div>
          ) : (
            <div className="booking-card-list">
              {filteredBookings.map((booking) => (
                <article key={booking.id} className="card booking-card">
                  <div className="booking-card-header">
                    <div>
                      <p className="eyebrow">Booking #{booking.id}</p>
                      <h3>{booking.event?.title || "Untitled event"}</h3>
                    </div>
                    <span className={`badge ${booking.bookingStatus === "CANCELLED" ? "cancelled" : "published"}`}>
                      {booking.bookingStatus}
                    </span>
                  </div>

                  <div className="detail-grid booking-detail-grid">
                    <div><span>Ticket type</span><strong>{booking.ticketType?.name || "Ticket"}</strong></div>
                    <div><span>Tickets</span><strong>{booking.numberOfTickets}</strong></div>
                    <div><span>Total</span><strong>€{booking.totalCost}</strong></div>
                    <div><span>Booked</span><strong>{formatDate(booking.bookingTime)}</strong></div>
                  </div>

                  <div className="actions">
                    <Link className="button secondary" to={`/events/${booking.event?.id}`}>
                      Event details
                    </Link>

                    {booking.event?.organizer?.id && (
                      <Link className="button secondary" to={buildMessageLink(booking)}>
                        Message organizer
                      </Link>
                    )}

                    {booking.bookingStatus !== "CANCELLED" && (
                      <button className="button secondary" onClick={() => handleCancelBooking(booking.id)}>
                        Cancel booking
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
