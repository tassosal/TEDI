import { useState } from "react";
import { Link } from "react-router-dom";
import api, { getApiErrorMessage } from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function ForgotPassword() {
  const [form, setForm] = useState({
    usernameOrEmail: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleRecover = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (form.newPassword !== form.confirmPassword) {
      setMessage({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/auth/recover-password", {
        usernameOrEmail: form.usernameOrEmail,
        newPassword: form.newPassword
      });

      setForm({
        usernameOrEmail: "",
        newPassword: "",
        confirmPassword: ""
      });
      setMessage({ type: "success", text: "Password updated. You can login with the new password." });
    } catch (err) {
      console.error("PASSWORD RECOVERY ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Could not update password.")
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="card form-card">
        <h2 className="page-title">Reset Password</h2>
        <StatusMessage message={message} />

        <form className="form-grid" onSubmit={handleRecover}>
          <input
            className="input"
            name="usernameOrEmail"
            placeholder="Username or email"
            value={form.usernameOrEmail}
            onChange={handleChange}
            required
          />

          <input
            className="input"
            name="newPassword"
            type="password"
            placeholder="New password"
            value={form.newPassword}
            onChange={handleChange}
            minLength="6"
            required
          />

          <input
            className="input"
            name="confirmPassword"
            type="password"
            placeholder="Confirm new password"
            value={form.confirmPassword}
            onChange={handleChange}
            minLength="6"
            required
          />

          <button className="button" type="submit" disabled={submitting}>
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>

        <p className="form-note">
          Remembered it? <Link to="/login">Back to login</Link>
        </p>
      </div>
    </main>
  );
}
