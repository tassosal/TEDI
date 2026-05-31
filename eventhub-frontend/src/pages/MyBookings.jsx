import { useEffect, useState } from "react";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState(null);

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

  return (
    <div>
      <h2 className="page-title">My Bookings</h2>
      <StatusMessage message={message} />

      {!userId ? (
        <div className="card empty-state">Please login first.</div>
      ) : bookings.length === 0 ? (
        <div className="card empty-state">No bookings found.</div>
      ) : (
        <div className="events-grid">
          {bookings.map((booking) => (
            <div key={booking.id} className="card event-card">
              <h3>Booking #{booking.id}</h3>

              <div className="event-meta">
                <div><strong>Event:</strong> {booking.event?.title}</div>
                <div><strong>Ticket Type:</strong> {booking.ticketType?.name}</div>
                <div><strong>Tickets:</strong> {booking.numberOfTickets}</div>
                <div><strong>Total Cost:</strong> €{booking.totalCost}</div>
                <div><strong>Status:</strong> {booking.bookingStatus}</div>
                <div><strong>Booking Time:</strong> {booking.bookingTime}</div>
              </div>

              <div className="actions">
                {booking.bookingStatus !== "CANCELLED" && (
                  <button
                    className="button secondary"
                    onClick={() => handleCancelBooking(booking.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
