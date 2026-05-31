export default function StatusMessage({ message }) {
  if (!message?.text) {
    return null;
  }

  return (
    <div className={`status-message ${message.type || "info"}`} role="status">
      {message.text}
    </div>
  );
}
