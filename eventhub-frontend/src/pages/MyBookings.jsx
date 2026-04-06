import { useState } from "react";
import api from "../api/axios";

export default function MyBookings() {
  const [attendeeId, setAttendeeId] = useState("");
  const [bookings, setBookings] = useState([]);

  const loadBookings = async () => {
    if (!attendeeId) {
      alert("Enter attendee ID");
      return;
    }

    try {
      const res = await api.get(`/bookings/my/${attendeeId}`);
      setBookings(res.data);
    } catch (err) {
      console.error("LOAD BOOKINGS ERROR:", err);
      alert(err.response?.data?.error || "Failed to load bookings");
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await api.put(`/bookings/${bookingId}/cancel`);

      setBookings((prev) =>
        prev.map((booking) => (booking.id === bookingId ? res.data : booking))
      );

      alert("Booking cancelled");
    } catch (err) {
      console.error("CANCEL BOOKING ERROR:", err);
      alert(err.response?.data?.error || "Failed to cancel booking");
    }
  };

  return (
    <div>
      <h2 className="page-title">My Bookings</h2>

      <div className="card form-card">
        <div className="form-grid">
          <input
            className="input"
            type="number"
            placeholder="Attendee ID"
            value={attendeeId}
            onChange={(e) => setAttendeeId(e.target.value)}
          />

          <button className="button" onClick={loadBookings}>
            Load My Bookings
          </button>
        </div>
      </div>

      <div style={{ height: "20px" }} />

      {bookings.length === 0 ? (
        <div className="card empty-state">No bookings found.</div>
      ) : (
        <div className="events-grid">
          {bookings.map((booking) => (
            <div key={booking.id} className="card event-card">
              <h3>Booking #{booking.id}</h3>

              <div className="event-meta">
                <div>
                  <strong>Event:</strong> {booking.event?.title}
                </div>
                <div>
                  <strong>Ticket Type:</strong> {booking.ticketType?.name}
                </div>
                <div>
                  <strong>Tickets:</strong> {booking.numberOfTickets}
                </div>
                <div>
                  <strong>Total Cost:</strong> €{booking.totalCost}
                </div>
                <div>
                  <strong>Status:</strong> {booking.bookingStatus}
                </div>
                <div>
                  <strong>Booking Time:</strong> {booking.bookingTime}
                </div>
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