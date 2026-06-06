import { useEffect, useMemo, useState } from "react";
import api, { getApiErrorMessage } from "../api/axios";
import StatusMessage from "../components/StatusMessage";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [view, setView] = useState("pending");
  const [message, setMessage] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [recommendationMetrics, setRecommendationMetrics] = useState(null);
  const [evaluatingRecommendations, setEvaluatingRecommendations] = useState(false);

  useEffect(() => {
    let isMounted = true;

    api.get("/admin/users")
      .then((res) => {
        if (!isMounted) return;

        setUsers(res.data);
        setSelectedUserId((currentId) => currentId || res.data[0]?.id || null);
      })
      .catch((err) => {
        console.error("LOAD USERS ERROR:", err);
        setMessage({
          type: "error",
          text: err.response?.data?.error || "Failed to load users."
        });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleUsers = useMemo(() => {
    if (view === "pending") {
      return users.filter((user) => user.status === "PENDING");
    }
    return users;
  }, [users, view]);

  const selectedUser = visibleUsers.find((user) => user.id === selectedUserId) || visibleUsers[0];

  const approveUser = async (id) => {
    try {
      const res = await api.put(`/admin/users/${id}/approve`);
      setUsers((prev) => prev.map((user) => user.id === id ? res.data : user));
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
      const res = await api.put(`/admin/users/${id}/reject`);
      setUsers((prev) => prev.map((user) => user.id === id ? res.data : user));
      setMessage({ type: "success", text: "User rejected." });
    } catch (err) {
      console.error("REJECT USER ERROR:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to reject user."
      });
    }
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportEvents = async (format) => {
    setMessage(null);
    setExporting(true);

    try {
      const res = await api.get(`/admin/events/export/${format}`, {
        responseType: "blob"
      });

      downloadBlob(
        res.data,
        format === "json" ? "eventhub-events.json" : "eventhub-events.xml"
      );
      setMessage({ type: "success", text: `Events exported as ${format.toUpperCase()}.` });
    } catch (err) {
      console.error("EXPORT EVENTS ERROR:", err);
      setMessage({
        type: "error",
        text: "Failed to export events."
      });
    } finally {
      setExporting(false);
    }
  };

  const evaluateRecommendations = async () => {
    setMessage(null);
    setEvaluatingRecommendations(true);

    try {
      const res = await api.get("/admin/recommendations/evaluate", {
        params: { limit: 5 }
      });
      setRecommendationMetrics(res.data);
      setMessage({ type: "success", text: "Recommendation model evaluated." });
    } catch (err) {
      console.error("RECOMMENDATION METRICS ERROR:", err);
      setMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to evaluate recommendations.")
      });
    } finally {
      setEvaluatingRecommendations(false);
    }
  };

  const formatMetric = (value) => Number(value || 0).toFixed(3);

  return (
    <main className="admin-page">
      <section className="events-heading">
        <p className="eyebrow">Admin Workspace</p>
        <h2>User Management</h2>
        <p>Browse registered users, inspect their submitted details, and handle pending approvals.</p>
      </section>

      <StatusMessage message={message} />

      <section className="card admin-export-panel">
        <div>
          <p className="eyebrow">Event exports</p>
          <h3>Download event data</h3>
        </div>
        <div className="actions">
          <button className="button secondary" onClick={() => exportEvents("json")} disabled={exporting}>
            Export JSON
          </button>
          <button className="button secondary" onClick={() => exportEvents("xml")} disabled={exporting}>
            Export XML
          </button>
        </div>
      </section>

      <section className="card admin-recommendation-panel">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">Recommendations</p>
            <h3>Biased Matrix Factorization evaluation</h3>
          </div>
          <button className="button secondary" onClick={evaluateRecommendations} disabled={evaluatingRecommendations}>
            {evaluatingRecommendations ? "Evaluating..." : "Evaluate BMF"}
          </button>
        </div>

        {recommendationMetrics ? (
          <div className="metric-grid">
            <div><span>Precision@{recommendationMetrics.k}</span><strong>{formatMetric(recommendationMetrics.precisionAtK)}</strong></div>
            <div><span>Recall@{recommendationMetrics.k}</span><strong>{formatMetric(recommendationMetrics.recallAtK)}</strong></div>
            <div><span>MAP@{recommendationMetrics.k}</span><strong>{formatMetric(recommendationMetrics.meanAveragePrecisionAtK)}</strong></div>
            <div><span>RMSE</span><strong>{formatMetric(recommendationMetrics.rmse)}</strong></div>
            <div><span>Interactions</span><strong>{recommendationMetrics.totalInteractions}</strong></div>
            <div><span>Train / holdout</span><strong>{recommendationMetrics.trainInteractions} / {recommendationMetrics.holdoutInteractions}</strong></div>
            <div><span>Users evaluated</span><strong>{recommendationMetrics.usersEvaluated}</strong></div>
            <div><span>Factors / iterations</span><strong>{recommendationMetrics.factors} / {recommendationMetrics.iterations}</strong></div>
          </div>
        ) : (
          <div className="empty-state compact-empty">Run evaluation after creating visits or bookings.</div>
        )}
      </section>

      <div className="segmented-control">
        <button className={view === "pending" ? "active" : ""} onClick={() => setView("pending")}>
          Pending ({users.filter((user) => user.status === "PENDING").length})
        </button>
        <button className={view === "all" ? "active" : ""} onClick={() => setView("all")}>
          All Users ({users.length})
        </button>
      </div>

      {visibleUsers.length === 0 ? (
        <div className="card empty-state">No users in this view.</div>
      ) : (
        <div className="admin-layout">
          <div className="card user-list-panel">
            {visibleUsers.map((user) => (
              <button
                className={`user-list-item ${selectedUser?.id === user.id ? "active" : ""}`}
                key={user.id}
                onClick={() => setSelectedUserId(user.id)}
              >
                <strong>{user.username}</strong>
                <span>{user.firstName} {user.lastName}</span>
                <span>{user.role} · {user.status}</span>
              </button>
            ))}
          </div>

          {selectedUser && (
            <div className="card admin-user-card">
              <div className="admin-card-header">
                <div>
                  <p className="eyebrow">User details</p>
                  <h3>{selectedUser.username}</h3>
                </div>
                <span className={`badge ${selectedUser.status === "APPROVED" ? "published" : selectedUser.status === "REJECTED" ? "cancelled" : "draft"}`}>
                  {selectedUser.status}
                </span>
              </div>

              <div className="detail-grid">
                <div><span>Full name</span><strong>{selectedUser.firstName} {selectedUser.lastName}</strong></div>
                <div><span>Email</span><strong>{selectedUser.email}</strong></div>
                <div><span>Phone</span><strong>{selectedUser.phone || "Not provided"}</strong></div>
                <div><span>Role</span><strong>{selectedUser.role}</strong></div>
                <div><span>Address</span><strong>{selectedUser.address || "Not provided"}</strong></div>
                <div><span>City</span><strong>{selectedUser.city || "Not provided"}</strong></div>
                <div><span>Country</span><strong>{selectedUser.country || "Not provided"}</strong></div>
                <div><span>Latitude</span><strong>{selectedUser.latitude ?? "Not provided"}</strong></div>
                <div><span>Longitude</span><strong>{selectedUser.longitude ?? "Not provided"}</strong></div>
                <div><span>AFM</span><strong>{selectedUser.afm || "Not provided"}</strong></div>
              </div>

              {selectedUser.status === "PENDING" && (
                <div className="actions">
                  <button className="button" onClick={() => approveUser(selectedUser.id)}>
                    Approve
                  </button>

                  <button className="button secondary" onClick={() => rejectUser(selectedUser.id)}>
                    Reject
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
