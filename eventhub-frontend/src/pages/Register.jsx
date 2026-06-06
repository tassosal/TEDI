import { Link } from "react-router-dom";
import { useState } from "react";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

const initialForm = {
  username: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "Greece",
  latitude: "",
  longitude: "",
  afm: "",
  role: "ATTENDEE"
};

export default function Register() {
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (form.password !== form.confirmPassword) {
      setMessage({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        username: form.username,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        city: form.city,
        country: form.country,
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
        afm: form.afm,
        role: form.role
      };

      await api.post("/auth/register", payload);
      setForm(initialForm);
      setMessage({
        type: "success",
        text: "Registration complete. Your account is pending administrator approval."
      });
    } catch (err) {
      console.error("REGISTER ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Registration failed."
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="form-page">
      <section className="form-page-heading">
        <p className="eyebrow">Join EventHub</p>
        <h2>Create Account</h2>
        <p>Your registration will be reviewed by an administrator before you can sign in.</p>
      </section>

      <div className="card page-form-card">
        <StatusMessage message={message} />

        <form className="form-grid two-column-form" onSubmit={handleRegister}>
          <div className="full-span section-header">
            <h3>Account</h3>
          </div>

          <input className="input" name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
          <input className="input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
          <input className="input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
          <input className="input" name="confirmPassword" type="password" placeholder="Confirm password" value={form.confirmPassword} onChange={handleChange} required />

          <div className="full-span section-header">
            <h3>Personal Information</h3>
          </div>

          <input className="input" name="firstName" placeholder="First name" value={form.firstName} onChange={handleChange} required />
          <input className="input" name="lastName" placeholder="Last name" value={form.lastName} onChange={handleChange} required />
          <input className="input" name="phone" placeholder="Phone" value={form.phone} onChange={handleChange} />
          <input className="input" name="afm" placeholder="AFM" value={form.afm} onChange={handleChange} />
          <input className="input full-span" name="address" placeholder="Address" value={form.address} onChange={handleChange} />
          <input className="input" name="city" placeholder="City" value={form.city} onChange={handleChange} />
          <input className="input" name="country" placeholder="Country" value={form.country} onChange={handleChange} />
          <input className="input" name="latitude" type="number" step="0.000001" placeholder="Latitude" value={form.latitude} onChange={handleChange} />
          <input className="input" name="longitude" type="number" step="0.000001" placeholder="Longitude" value={form.longitude} onChange={handleChange} />

          <select className="select" name="role" value={form.role} onChange={handleChange}>
            <option value="ATTENDEE">Attendee</option>
            <option value="ORGANIZER">Organizer</option>
          </select>

          <button className="button full-span" type="submit" disabled={submitting}>
            {submitting ? "Creating account..." : "Register"}
          </button>
        </form>

        <p className="form-note">
          Already approved? <Link to="/login">Login</Link>
        </p>
      </div>
    </main>
  );
}
