import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { getApiErrorMessage } from "../api/axios";
import StatusMessage from "../components/StatusMessage";
import { getSession } from "../auth/session";

const initialCompose = {
  eventId: "",
  recipientId: "",
  recipientUsername: "",
  eventTitle: "",
  subject: "",
  body: ""
};

export default function Messages() {
  const [searchParams] = useSearchParams();
  const [view, setView] = useState("inbox");
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [bookedEvents, setBookedEvents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const composeRef = useRef(null);
  const [compose, setCompose] = useState(() => ({
    eventId: searchParams.get("eventId") || "",
    recipientId: "",
    recipientUsername: "",
    eventTitle: "",
    subject: searchParams.get("subject") || "",
    body: ""
  }));

  const session = getSession();
  const userId = Number(session?.userId);
  const role = session?.role;

  const loadMessages = useCallback(async () => {
    if (!userId) return;

    try {
      const [inboxRes, sentRes] = await Promise.all([
        api.get(`/messages/inbox/${userId}`),
        api.get(`/messages/sent/${userId}`)
      ]);

      setInbox(inboxRes.data);
      setSent(sentRes.data);
      setSelectedId((currentId) => currentId || inboxRes.data[0]?.id || sentRes.data[0]?.id || null);
    } catch (err) {
      console.error("LOAD MESSAGES ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to load messages.")
      });
    }
  }, [userId]);

  const loadBookedEvents = useCallback(async () => {
    if (!userId || role !== "ATTENDEE") return;

    try {
      const res = await api.get(`/bookings/my/${userId}`);
      const eventsById = new Map();

      res.data
        .filter((booking) => booking.bookingStatus !== "CANCELLED" && booking.event?.organizer?.id)
        .forEach((booking) => {
          eventsById.set(booking.event.id, booking.event);
        });

      const events = Array.from(eventsById.values());
      setBookedEvents(events);

      const requestedEventId = Number(searchParams.get("eventId"));
      if (requestedEventId && events.some((event) => event.id === requestedEventId)) {
        setCompose((prev) => ({ ...prev, eventId: String(requestedEventId) }));
      }
    } catch (err) {
      console.error("LOAD MESSAGEABLE EVENTS ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to load your booked events.")
      });
    }
  }, [role, searchParams, userId]);

  useEffect(() => {
    const loadInitialData = async () => {
      await Promise.all([
        loadMessages(),
        loadBookedEvents()
      ]);
    };

    loadInitialData();
  }, [loadBookedEvents, loadMessages]);

  const activeMessages = view === "inbox" ? inbox : sent;
  const selectedMessage = useMemo(
    () => activeMessages.find((item) => item.id === selectedId) || activeMessages[0],
    [activeMessages, selectedId]
  );
  const hasReplyTarget = Boolean(compose.recipientId && compose.eventId);
  const canSubmit = role === "ATTENDEE" ? bookedEvents.length > 0 && Boolean(compose.eventId) : hasReplyTarget;

  const handleComposeChange = (e) => {
    setCompose({
      ...compose,
      [e.target.name]: e.target.value
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!userId) {
      setMessage({ type: "error", text: "Please login before sending messages." });
      return;
    }

    let recipientId = Number(compose.recipientId);
    let eventId = Number(compose.eventId);

    if (role === "ATTENDEE") {
      const selectedEvent = bookedEvents.find((event) => event.id === Number(compose.eventId));

      if (!selectedEvent) {
        setMessage({ type: "error", text: "Select one of your booked events before sending a message." });
        return;
      }

      recipientId = Number(selectedEvent.organizer.id);
      eventId = Number(selectedEvent.id);
    } else if (!recipientId || !eventId) {
      setMessage({ type: "error", text: "Open an inbox message and click Reply before sending." });
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/messages", {
        senderId: userId,
        recipientId,
        eventId,
        subject: compose.subject,
        body: compose.body
      });

      setCompose(initialCompose);
      setView("sent");
      setMessage({ type: "success", text: "Message sent." });
      await loadMessages();
    } catch (err) {
      console.error("SEND MESSAGE ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to send message.")
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = (item) => {
    setMessage(null);
    setCompose({
      eventId: String(item.eventId),
      recipientId: String(item.senderId),
      recipientUsername: item.senderUsername,
      eventTitle: item.eventTitle || "this event",
      subject: item.subject?.toLowerCase().startsWith("re:") ? item.subject : `Re: ${item.subject}`,
      body: ""
    });
    composeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearReplyTarget = () => {
    setCompose(initialCompose);
  };

  const handleSelect = async (item) => {
    setSelectedId(item.id);

    if (view !== "inbox" || !item.unread) {
      return;
    }

    try {
      const res = await api.put(`/messages/${item.id}/read`, null, {
        params: { userId }
      });

      setInbox((prev) => prev.map((messageItem) => messageItem.id === item.id ? res.data : messageItem));
    } catch (err) {
      console.error("MARK MESSAGE READ ERROR:", err);
    }
  };

  const handleDelete = async (item) => {
    setMessage(null);

    try {
      await api.delete(`/messages/${item.id}`, {
        params: { userId }
      });

      if (view === "inbox") {
        setInbox((prev) => prev.filter((messageItem) => messageItem.id !== item.id));
      } else {
        setSent((prev) => prev.filter((messageItem) => messageItem.id !== item.id));
      }

      setSelectedId(null);
      setMessage({ type: "success", text: "Message deleted from this mailbox." });
    } catch (err) {
      console.error("DELETE MESSAGE ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to delete message.")
      });
    }
  };

  const formatDate = (value) => {
    if (!value) return "";
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  };

  if (!userId) {
    return (
      <main className="messages-page">
        <div className="card empty-state">
          Please <Link to="/login">login</Link> to use messages.
        </div>
      </main>
    );
  }

  return (
    <main className="messages-page">
      <section className="events-heading">
        <p className="eyebrow">Messages</p>
        <h2>Inbox and sent mail.</h2>
        <p>Keep organizer-attendee communication attached to event bookings.</p>
      </section>

      <StatusMessage message={message} />

      <section className="card compose-panel" ref={composeRef}>
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">New message</p>
            <h2>Compose</h2>
          </div>
        </div>

        <form className="form-grid two-column-form" onSubmit={handleSend}>
          {role !== "ATTENDEE" ? (
            hasReplyTarget ? (
              <div className="reply-target full-span">
                <div>
                  <span>Replying to</span>
                  <strong>{compose.recipientUsername}</strong>
                  <small>{compose.eventTitle}</small>
                </div>
                <button className="button secondary" type="button" onClick={clearReplyTarget}>
                  Cancel reply
                </button>
              </div>
            ) : (
              <div className="empty-state full-span compact-empty">
                Open an inbox message and click Reply to answer an attendee.
              </div>
            )
          ) : bookedEvents.length === 0 ? (
            <div className="empty-state full-span compact-empty">
              Book an event first, then you can message its organizer.
            </div>
          ) : (
            <label className="field full-span">
              <span>Booked event</span>
              <select className="select" name="eventId" value={compose.eventId} onChange={handleComposeChange} required>
                <option value="">Select one of your bookings</option>
                {bookedEvents.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title} - organizer: {event.organizer?.username}
                  </option>
                ))}
              </select>
            </label>
          )}

          <input className="input full-span" name="subject" placeholder="Subject" value={compose.subject} onChange={handleComposeChange} required disabled={!canSubmit} />
          <textarea className="textarea full-span" name="body" rows="4" placeholder="Write your message" value={compose.body} onChange={handleComposeChange} required disabled={!canSubmit} />
          <button className="button full-span" type="submit" disabled={submitting || !canSubmit}>
            {submitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      </section>

      <div className="segmented-control">
        <button className={view === "inbox" ? "active" : ""} onClick={() => { setView("inbox"); setSelectedId(null); }}>
          Inbox ({inbox.length})
        </button>
        <button className={view === "sent" ? "active" : ""} onClick={() => { setView("sent"); setSelectedId(null); }}>
          Sent ({sent.length})
        </button>
      </div>

      {activeMessages.length === 0 ? (
        <div className="card empty-state">No messages in this mailbox.</div>
      ) : (
        <section className="messages-layout">
          <div className="card message-list-panel">
            {activeMessages.map((item) => (
              <button
                className={`message-list-item ${selectedMessage?.id === item.id ? "active" : ""} ${item.unread && view === "inbox" ? "unread" : ""}`}
                key={item.id}
                onClick={() => handleSelect(item)}
              >
                <span>{view === "inbox" ? item.senderUsername : item.recipientUsername}</span>
                <strong>{item.subject}</strong>
                <small>{formatDate(item.sentAt)}</small>
              </button>
            ))}
          </div>

          {selectedMessage && (
            <article className="card message-detail-card">
              <div className="message-detail-header">
                <div>
                  <p className="eyebrow">{selectedMessage.eventTitle || "General message"}</p>
                  <h3>{selectedMessage.subject}</h3>
                </div>
                {selectedMessage.unread && view === "inbox" && <span className="badge draft">Unread</span>}
              </div>

              <div className="detail-grid">
                <div><span>From</span><strong>{selectedMessage.senderUsername}</strong></div>
                <div><span>To</span><strong>{selectedMessage.recipientUsername}</strong></div>
                <div><span>Sent</span><strong>{formatDate(selectedMessage.sentAt)}</strong></div>
                <div><span>Event</span><strong>{selectedMessage.eventTitle || "None"}</strong></div>
              </div>

              <p className="message-body">{selectedMessage.body}</p>

              <div className="actions">
                {view === "inbox" && selectedMessage.eventId && (
                  <button className="button" onClick={() => handleReply(selectedMessage)}>
                    Reply
                  </button>
                )}
                {selectedMessage.eventId && (
                  <Link className="button secondary" to={`/events/${selectedMessage.eventId}`}>
                    Event details
                  </Link>
                )}
                <button className="button secondary" onClick={() => handleDelete(selectedMessage)}>
                  Delete
                </button>
              </div>
            </article>
          )}
        </section>
      )}
    </main>
  );
}
