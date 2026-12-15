import AccessiblePlaces from "./AccessiblePlaces";
import BarrierReports from "./BarrierReports";
import { useState } from "react";
import {
    MapPin,
    Accessibility,
    Flag,
    Route,
    LayoutDashboard,
    Bell,
    Search,
    ArrowUpRight,
    Compass,
    ShieldCheck,
    Menu,
    LogOut,
} from "lucide-react";

import { motion } from "framer-motion";
import "./Dashboard.css";

export default function Dashboard({ user, onLogout }) {
    const [activePage, setActivePage] = useState("Overview");

    const firstName = user?.full_name?.split(" ")[0] || "Explorer";

    const actions = [
        {
            icon: <MapPin />,
            title: "Find Accessible Places",
            description: "Discover places that welcome everyone.",
            button: "Explore places",
            color: "mint",
            page: "Accessible Places",
        },
        {
            icon: <Flag />,
            title: "Report a Barrier",
            description: "Help identify obstacles in your city.",
            button: "Report now",
            color: "coral",
            page: "Barrier Reports",
        },
        {
            icon: <Route />,
            title: "Accessible Routes",
            description: "Explore routes with accessibility in mind.",
            button: "Find a route",
            color: "amber",
            page: "Accessible Routes",
        },
    ];

    return (
        <div className="dashboard">
            {/* SIDEBAR */}
            <aside className="dashboard-sidebar">

                <div className="dashboard-brand">
                    <div className="brand-symbol">
                        <Accessibility size={25} />
                    </div>
                    <span>ACCESSVERSE</span>
                </div>

                <p className="sidebar-label">WORKSPACE</p>

                <nav className="sidebar-nav">
                    <button
                        className={`nav-item ${activePage === "Overview" ? "active" : ""}`}
                        onClick={() => setActivePage("Overview")}
                    >
                        <LayoutDashboard size={19} />
                        Overview
                    </button>

                    <button
                        className={`nav-item ${activePage === "Accessible Places" ? "active" : ""}`}
                        onClick={() => setActivePage("Accessible Places")}
                    >
                        <MapPin size={19} />
                        Accessible Places
                    </button>

                    <button
                        className={`nav-item ${activePage === "Barrier Reports" ? "active" : ""}`}
                        onClick={() => setActivePage("Barrier Reports")}
                    >
                        <Flag size={19} />
                        Barrier Reports
                    </button>

                    <button
                        className={`nav-item ${activePage === "Accessible Routes" ? "active" : ""}`}
                        onClick={() => setActivePage("Accessible Routes")}
                    >
                        <Route size={19} />
                        Accessible Routes
                    </button>
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-note">
                        <ShieldCheck size={21} />
                        <p>Every report helps build a more inclusive city.</p>
                    </div>

                    <button className="logout-button" onClick={onLogout}>
                        <LogOut size={18} />
                        Sign out
                    </button>
                </div>
            </aside>

            {/* MAIN AREA */}
            <main className="dashboard-main">

                {/* TOP HEADER */}
                <header className="dashboard-header">
                    <div className="mobile-brand">
                        <Accessibility size={23} />
                        ACCESSVERSE
                    </div>

                    <div className="header-search">
                        <Search size={18} />
                        <input placeholder="Search places, routes..." />
                    </div>

                    <div className="header-user">
                        <button
                            className="notification-button"
                            aria-label="Notifications"
                        >
                            <Bell size={19} />
                            <span />
                        </button>

                        <div className="user-avatar">
                            {firstName.charAt(0).toUpperCase()}
                        </div>

                        <span className="header-user-name">{firstName}</span>
                        <Menu className="mobile-menu" size={21} />
                    </div>
                </header>

                {/* OVERVIEW PAGE */}
                {activePage === "Overview" && (
                    <section className="dashboard-content">

                        <div className="welcome-row">
                            <div>
                                <p className="eyebrow">
                                    YOUR INCLUSIVE CITY STARTS HERE
                                </p>

                                <h1>
                                    Hello, {firstName} <span>✦</span>
                                </h1>

                                <p className="welcome-description">
                                    Let's make the world easier to navigate,
                                    one step at a time.
                                </p>
                            </div>

                            <div className="date-label">
                                <Compass size={17} />
                                Explore without limits
                            </div>
                        </div>

                        <motion.section
                            className="dashboard-hero"
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6 }}
                        >
                            <div className="hero-glow" />

                            <div className="hero-content">
                                <p className="hero-kicker">A CITY FOR EVERYONE</p>

                                <h2>
                                    Accessibility isn't
                                    <br />
                                    a privilege. It's a right.
                                </h2>

                                <p>
                                    Discover better spaces, highlight barriers,
                                    and help create a city where nobody is left behind.
                                </p>

                                <button
                                    className="hero-link"
                                    onClick={() => setActivePage("Accessible Places")}
                                >
                                    Start exploring <ArrowUpRight size={18} />
                                </button>
                            </div>

                            <div className="hero-visual" aria-hidden="true">
                                <div className="hero-orbit orbit-one" />
                                <div className="hero-orbit orbit-two" />
                                <div className="hero-orbit orbit-three" />

                                <div className="hero-center">
                                    <Accessibility size={58} strokeWidth={1.4} />
                                </div>

                                <span className="hero-dot dot-one" />
                                <span className="hero-dot dot-two" />
                                <span className="hero-dot dot-three" />
                            </div>
                        </motion.section>

                        <section className="dashboard-section">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">TAKE ACTION</p>
                                    <h2>Where would you like to begin?</h2>
                                </div>

                                <span className="section-caption">
                                    Make every journey count.
                                </span>
                            </div>

                            <div className="action-grid">
                                {actions.map((action, index) => (
                                    <motion.article
                                        className={`action-card ${action.color}`}
                                        key={action.title}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.12 }}
                                        whileHover={{ y: -6 }}
                                    >
                                        <div className="action-icon">
                                            {action.icon}
                                        </div>

                                        <h3>{action.title}</h3>
                                        <p>{action.description}</p>

                                        <button
                                            className="action-link"
                                            onClick={() => setActivePage(action.page)}
                                        >
                                            {action.button}
                                            <ArrowUpRight size={17} />
                                        </button>
                                    </motion.article>
                                ))}
                            </div>
                        </section>

                    </section>
                )}

                {/* ACCESSIBLE PLACES PAGE */}
                {activePage === "Accessible Places" && (
                    <AccessiblePlaces />
                )}

                {/* BARRIER REPORTS PAGE */}
                {activePage === "Barrier Reports" && (
                    <BarrierReports />
                )}

                {/* ACCESSIBLE ROUTES PAGE */}
                {activePage === "Accessible Routes" && (
                    <section className="dashboard-content page-content">
                        <p className="eyebrow">MOVE WITHOUT LIMITS</p>
                        <h1>Accessible Routes</h1>

                        <div className="page-placeholder">
                            <Route size={45} />
                            <h2>Plan an accessible journey</h2>
                            <p>
                                Explore routes designed with accessibility in mind.
                            </p>
                        </div>
                    </section>
                )}

            </main>
        </div>
    );
}
