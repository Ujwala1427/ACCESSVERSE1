
import { useState } from "react";
import {
    Accessibility,
    ArrowRight,
    Eye,
    EyeOff,
} from "lucide-react";
import "./Auth.css";

export default function Auth({ onBack, onLogin }) {
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        const endpoint = isLogin
            ? "http://localhost:5000/api/login"
            : "http://localhost:5000/api/register";

        const payload = isLogin
            ? { email, password }
            : { full_name: fullName, email, password };

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Something went wrong.");
            }

            // Send user information to App.jsx
            onLogin?.(data.user);

        } catch (err) {
            setError(
                err.message === "Failed to fetch"
                    ? "Cannot connect to backend. Please start Flask."
                    : err.message
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <div className="auth-glow" />

            <button className="auth-brand" onClick={onBack}>
                <Accessibility size={25} />
                ACCESSVERSE
            </button>

            <section className="auth-layout">
                <div className="auth-message">
                    <span className="auth-eyebrow">
                        A MORE INCLUSIVE WORLD
                    </span>

                    <h1>
                        Every journey
                        <br />
                        deserves to
                        <br />
                        <span>belong.</span>
                    </h1>

                    <p>
                        Find accessible places, discover safer routes,
                        and help build a city without barriers.
                    </p>
                </div>

                <div className="auth-card">
                    <div className="auth-tabs">
                        <button
                            className={isLogin ? "active" : ""}
                            onClick={() => {
                                setIsLogin(true);
                                setError("");
                            }}
                        >
                            Sign in
                        </button>

                        <button
                            className={!isLogin ? "active" : ""}
                            onClick={() => {
                                setIsLogin(false);
                                setError("");
                            }}
                        >
                            Create account
                        </button>
                    </div>

                    <h2>
                        {isLogin ? "Welcome back." : "Join ACCESSVERSE."}
                    </h2>

                    <p className="auth-subtitle">
                        {isLogin
                            ? "Continue your journey towards an accessible world."
                            : "Create an account and help make every journey inclusive."}
                    </p>

                    <form onSubmit={handleSubmit}>
                        {!isLogin && (
                            <label>
                                Full name
                                <input
                                    type="text"
                                    placeholder="Enter your name"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                />
                            </label>
                        )}

                        <label>
                            Email address
                            <input
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </label>

                        <label>
                            Password
                            <div className="password-field">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </label>

                        {error && (
                            <p style={{ color: "#ff9999", fontSize: "13px" }}>
                                {error}
                            </p>
                        )}

                        <button
                            className="auth-submit"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Please wait..."
                                : isLogin
                                    ? "Sign in"
                                    : "Create account"}

                            {!loading && <ArrowRight size={18} />}
                        </button>
                    </form>

                    <p className="auth-switch">
                        {isLogin
                            ? "New to ACCESSVERSE?"
                            : "Already have an account?"}

                        <button
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError("");
                            }}
                        >
                            {isLogin ? "Create account" : "Sign in"}
                        </button>
                    </p>
                </div>
            </section>
        </main>
    );
}
