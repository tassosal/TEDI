import { useEffect, useState } from "react";
import api from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function AdminDashboard() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let isMounted = true;

    api.get("/admin/users/pending")
      .then((res) => {
        if (isMounted) {
          setPendingUsers(res.data);
        }
      })
      .catch((err) => {
        console.error("LOAD PENDING USERS ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load pending users."
        });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const approveUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/approve`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== id));
      setMessage({ type: "success", text: "User approved." });
    } catch (err) {
      console.error("APPROVE USER ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to approve user."
      });
    }
  };

  const rejectUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/reject`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== id));
      setMessage({ type: "success", text: "User rejected." });
    } catch (err) {
      console.error("REJECT USER ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to reject user."
      });
    }
  };

  return (
    <div>
      <h2 className="page-title">Admin Dashboard</h2>
      <StatusMessage message={message} />

      {pendingUsers.length === 0 ? (
        <div className="card empty-state">No pending users.</div>
      ) : (
        <div className="admin-user-grid">
          {pendingUsers.map((user) => (
            <div key={user.id} className="card admin-user-card">
              <div className="admin-card-header">
                <div>
                  <p className="eyebrow">Pending approval</p>
                  <h3>{user.username}</h3>
                </div>
                <span className="badge draft">{user.role}</span>
              </div>

              <div className="detail-grid">
                <div><span>Full name</span><strong>{user.firstName} {user.lastName}</strong></div>
                <div><span>Email</span><strong>{user.email}</strong></div>
                <div><span>Phone</span><strong>{user.phone || "Not provided"}</strong></div>
                <div><span>Address</span><strong>{user.address || "Not provided"}</strong></div>
                <div><span>City</span><strong>{user.city || "Not provided"}</strong></div>
                <div><span>Country</span><strong>{user.country || "Not provided"}</strong></div>
                <div><span>AFM</span><strong>{user.afm || "Not provided"}</strong></div>
                <div><span>Status</span><strong>{user.status}</strong></div>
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
