import { useState } from "react";
import api from "../api/axios";

export default function CreateEvent() {
  const [form, setForm] = useState({
    title: "",
    category: "",
    eventType: "",
    venue: "",
    city: "",
    status: "DRAFT"
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async () => {
    try {
      await api.post("/events", {
        // 👇 user inputs
        ...form,

        // 👇 hidden defaults (backend requirements)
        address: "Default Address",
        country: "Greece",
        latitude: 37.98,
        longitude: 23.72,
        startDateTime: "2026-07-01T20:00:00",
        endDateTime: "2026-07-01T23:00:00",
        capacity: 100,
        description: "Created from frontend",
        organizerId: 1,
        ticketTypes: [
          {
            name: "General",
            price: 20,
            quantity: 100
          }
        ]
      });

      alert("Event created successfully");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || "Failed to create event");
    }
  };

  return (
    <div>
      <h2>Create Event</h2>

      <input name="title" placeholder="Title" onChange={handleChange} />
      <input name="category" placeholder="Category" onChange={handleChange} />
      <input name="eventType" placeholder="Type" onChange={handleChange} />
      <input name="venue" placeholder="Venue" onChange={handleChange} />
      <input name="city" placeholder="City" onChange={handleChange} />

      <select name="status" onChange={handleChange}>
        <option value="">Select status</option>
        <option value="DRAFT">DRAFT</option>
        <option value="PUBLISHED">PUBLISHED</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>

      <button onClick={handleSubmit}>Create</button>
    </div>
  );
}