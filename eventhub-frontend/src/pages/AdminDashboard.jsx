import { useEffect, useState } from "react";
import api from "../api/axios";

export default function AdminDashboard() {
  const [pendingUsers, setPendingUsers] = useState([]);

  const loadPendingUsers = async () => {
    try {
      const res = await api.get("/admin/users/pending");
      setPendingUsers(res.data);
    } catch (err) {
      console.error("LOAD PENDING USERS ERROR:", err);
      alert(err.response?.data?.error || "Failed to load pending users");
    }
  };

  useEffect(() => {
    loadPendingUsers();
  }, []);

  const approveUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/approve`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== id));
      alert("User approved");
    } catch (err) {
      console.error("APPROVE USER ERROR:", err);
      alert(err.response?.data?.error || "Failed to approve user");
    }
  };

  const rejectUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/reject`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== id));
      alert("User rejected");
    } catch (err) {
      console.error("REJECT USER ERROR:", err);
      alert(err.response?.data?.error || "Failed to reject user");
    }
  };

  return (
    <div>
      <h2 className="page-title">Admin Dashboard</h2>

      {pendingUsers.length === 0 ? (
        <div className="card empty-state">No pending users.</div>
      ) : (
        <div className="events-grid">
          {pendingUsers.map((user) => (
            <div key={user.id} className="card event-card">
              <h3>{user.username}</h3>

              <div className="event-meta">
                <div><strong>Name:</strong> {user.firstName} {user.lastName}</div>
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>Role:</strong> {user.role}</div>
                <div><strong>Status:</strong> {user.status}</div>
              </div>

              <div className="actions">
                <button className="button" onClick={() => approveUser(user.id)}>
                  Approve
                </button>

                <button className="button secondary" onClick={() => rejectUser(user.id)}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}