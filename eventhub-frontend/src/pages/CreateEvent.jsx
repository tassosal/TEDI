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
        ...form,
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
    <div className="card form-card">
      <h2 className="page-title">Create Event</h2>

      <div className="form-grid">
        <input className="input" name="title" placeholder="Title" onChange={handleChange} />
        <input className="input" name="category" placeholder="Category" onChange={handleChange} />
        <input className="input" name="eventType" placeholder="Type" onChange={handleChange} />
        <input className="input" name="venue" placeholder="Venue" onChange={handleChange} />
        <input className="input" name="city" placeholder="City" onChange={handleChange} />

        <select className="select" name="status" value={form.status} onChange={handleChange}>
          <option value="DRAFT">DRAFT</option>
          <option value="PUBLISHED">PUBLISHED</option>
        </select>

        <button className="button" onClick={handleSubmit}>
          Create
        </button>
      </div>
    </div>
  );
}