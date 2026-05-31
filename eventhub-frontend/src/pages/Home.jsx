import { Link } from "react-router-dom";

const homepageImage = "/src/assets/homepage.jpg";

export default function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <img className="home-hero-image" src={homepageImage} alt="" />
        <div className="home-hero-overlay" />

        <div className="home-hero-content">
          <p className="eyebrow">EventHub</p>
          <h1>Discover, organize, and book events in one place.</h1>
          <p>
            EventHub connects organizers with attendees through event publishing,
            ticket availability, booking management, and admin-approved user access.
          </p>

          <div className="hero-actions">
            <Link className="button" to="/events">
              Browse Events
            </Link>
            <Link className="button secondary" to="/register">
              Create Account
            </Link>
          </div>
        </div>
      </section>

      <section className="home-summary">
        <div>
          <span className="summary-number">4</span>
          <span className="summary-label">User roles</span>
        </div>
        <div>
          <span className="summary-number">JWT</span>
          <span className="summary-label">Secure access</span>
        </div>
        <div>
          <span className="summary-number">Live</span>
          <span className="summary-label">Ticket availability</span>
        </div>
      </section>
    </main>
  );
}
