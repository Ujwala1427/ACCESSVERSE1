
import { useState } from "react";
import {
  Accessibility,
  ArrowRight,
  MapPin,
  Route,
  Building2,
  Menu,
} from "lucide-react";

import Auth from "./Auth";
import Dashboard from "./Dashboard";
import "./App.css";

export default function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);

  // Show dashboard after successful authentication
  if (loggedInUser) {
    return (
      <Dashboard
        user={loggedInUser}
        onLogout={() => {
          setLoggedInUser(null);
          setShowAuth(false);
        }}
      />
    );
  }

  // Show login and registration
  if (showAuth) {
    return (
      <Auth
        onBack={() => setShowAuth(false)}
        onLogin={(user) => setLoggedInUser(user)}
      />
    );
  }

  // Main landing page
  return (
    <div className="landing">

      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grid-overlay" />

      {/* NAVIGATION */}
      <nav className="navbar">

        <div className="brand">
          <span className="brand-icon">
            <Accessibility size={23} />
          </span>
          <span>ACCESSVERSE</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#mission">Our Mission</a>
          <a href="#explore">Explore</a>
        </div>

        <button
          className="nav-cta"
          onClick={() => setShowAuth(true)}
        >
          Get Started <ArrowRight size={16} />
        </button>

        <button
          className="mobile-menu"
          aria-label="Get started"
          onClick={() => setShowAuth(true)}
        >
          <Menu size={25} />
        </button>

      </nav>

      {/* HERO SECTION */}
      <main className="hero" id="home">

        <section className="hero-content">

          <div className="eyebrow">
            <span className="live-dot" />
            A CITY THAT LEAVES NOBODY BEHIND
          </div>

          <h1>
            The world moves.
            <br />
            <span>Everyone belongs.</span>
          </h1>

          <p>
            Discover accessible places, report everyday barriers,
            and help create a world where everyone can move freely.
          </p>

          <div className="hero-actions">

            <button
              className="primary-btn"
              onClick={() => setShowAuth(true)}
            >
              Get Started <ArrowRight size={19} />
            </button>

            <a className="secondary-btn" href="#mission">
              Discover our mission <span>↗</span>
            </a>

          </div>

          <div className="hero-note">
            <span className="note-line" />
            ACCESSIBILITY IS EVERYONE'S RIGHT
          </div>

        </section>

        {/* ANIMATED ACCESSIBILITY VISUAL */}
        <section className="visual" id="explore">

          <div className="visual-label">
            <span className="label-dot" />
            CONNECTING EVERYONE
          </div>

          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />

          <svg
            className="route-svg"
            viewBox="0 0 600 570"
            fill="none"
            aria-hidden="true"
          >
            <path d="M100 150 C180 150 180 250 300 285 S430 380 490 400" />
            <path d="M140 430 C220 390 190 300 300 285 S380 150 460 130" />
            <path d="M300 60 C300 170 420 200 300 285 S170 400 180 510" />
          </svg>

          <div className="central-orb">
            <div className="orb-inner">
              <Accessibility size={65} strokeWidth={1.4} />
              <span>ACCESS FOR ALL</span>
            </div>
          </div>

          <div className="map-node node-one">
            <MapPin size={22} />
          </div>

          <div className="map-node node-two">
            <Route size={22} />
          </div>

          <div className="map-node node-three">
            <Building2 size={22} />
          </div>

          <div className="visual-caption">
            ONE CITY. <span>ENDLESS POSSIBILITIES.</span>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="bottom-bar" id="mission">
        <span>DESIGNED FOR EVERYONE</span>
        <span>A CITY THAT LEAVES NOBODY BEHIND.</span>
      </footer>

    </div>
  );
}
