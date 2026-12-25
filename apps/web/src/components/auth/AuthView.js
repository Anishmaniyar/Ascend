"use client";

import { useState } from "react";
import Link from "next/link";
import { loginRequest, registerRequest } from "@/lib/auth/session";

export default function AuthView({ initialMode = "signin" }) {
  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const isSignin = mode === "signin";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isSignin) {
        await loginRequest(email, password);
        window.location.href = "/dashboard";
      } else {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        await registerRequest(name, email, password);
        setSuccess("Account created. Please sign in.");
        setMode("signin");
        setPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-visual">
        <div className="auth-visual__pattern" aria-hidden="true" />
        <Link href="/" className="auth-visual__brand" aria-label="Ascend home">
          <span className="brand__mark">A</span>
          <span>Ascend</span>
        </Link>
        <p className="auth-visual__tagline" aria-hidden="true">
          Solve once.
          <span>Remember forever.</span>
        </p>
      </aside>

      <main className="auth-panel">
        <div className="auth-panel__top">
          <Link href="/" className="auth-panel__home brand" aria-label="Ascend home">
            <span className="brand__mark">A</span>
            <span className="brand__name">Ascend</span>
          </Link>
        </div>

        <div className="auth-panel__body page-enter">
          <div className="auth-tabs" role="tablist" aria-label="Authentication">
            <button
              type="button"
              role="tab"
              aria-selected={isSignin}
              onClick={() => setMode("signin")}
              className={`auth-tab${isSignin ? " is-active" : ""}`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isSignin}
              onClick={() => setMode("signup")}
              className={`auth-tab${!isSignin ? " is-active" : ""}`}
            >
              Sign up
            </button>
          </div>

          <h1 className="auth-title">
            {isSignin ? "Welcome back." : "Create your account."}
          </h1>
          <p className="auth-sub">
            {isSignin
              ? "Sign in to pick up where you left off."
              : "Start practising in under a minute."}
          </p>

          {error && (
            <p className="notice-box notice-box--danger mt-5" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="notice-box mt-5" role="status">
              {success}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-5" style={{ display: "grid", gap: 12 }}>
            {!isSignin && (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="input"
                required
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="input"
              required
            />
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="input"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="btn btn--ghost btn--sm"
                style={{ position: "absolute", right: 6, top: 6 }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {!isSignin && (
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="input"
                required
              />
            )}
            {!isSignin && (
              <p className="hint">
                Use at least 8 characters with an uppercase letter, a lowercase
                letter, and a number.
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn--primary btn--block">
              {loading
                ? "Please wait..."
                : isSignin
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <p className="auth-panel__foot">
            {isSignin ? "New to Ascend?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => setMode(isSignin ? "signup" : "signin")}
            >
              {isSignin ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>

        <p className="auth-copy">© 2026 Ascend · Secure email and password.</p>
      </main>
    </div>
  );
}