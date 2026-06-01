import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    password: ""
  });
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);

    try {
      const res = await api.post("/auth/login", form);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("username", res.data.username);
      localStorage.setItem("userId", res.data.id);
      setMessage({ type: "success", text: "Login successful. Redirecting to events..." });
      setTimeout(() => navigate("/events"), 600);
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Login failed."
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="card form-card">
      <h2 className="page-title">Login</h2>
      <StatusMessage message={message} />

      <form className="form-grid" onSubmit={handleLogin}>
        <input
          className="input"
          type="text"
          placeholder="Username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          required
        />

        <input
          className="input"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />

        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="form-note">
        <Link to="/forgot-password">Forgot password?</Link>
      </p>

      <p className="form-note">
        Need an account? <Link to="/register">Register</Link>
      </p>
      </div>
    </main>
  );
}
