"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
} from "@/components/ui/icons";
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

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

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
          <Link href="/" className="auth-brand" aria-label="Ascend home">
            <span className="brand__mark">A</span>
            <span>Ascend</span>
          </Link>
          <Link href="/" className="auth-back">
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to home
          </Link>
        </div>

        <div className="auth-panel__body page-enter">
          <div className="auth-tabs" role="tablist" aria-label="Authentication">
            <button
              type="button"
              role="tab"
              aria-selected={isSignin}
              onClick={() => switchMode("signin")}
              className={`auth-tab${isSignin ? " is-active" : ""}`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isSignin}
              onClick={() => switchMode("signup")}
              className={`auth-tab${!isSignin ? " is-active" : ""}`}
            >
              Sign up
            </button>
          </div>

          <p className="auth-eyebrow">
            {isSignin ? "Account access" : "New account"}
          </p>
          <h1 className="auth-title">
            {isSignin ? "Welcome back." : "Create your account."}
          </h1>
          <p className="auth-sub">
            {isSignin
              ? "Sign in to pick up where you left off."
              : "Start practising in under a minute."}
          </p>

          {error && (
            <p className="auth-alert auth-alert--error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="auth-alert auth-alert--success" role="status">
              {success}
            </p>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {!isSignin && (
              <label className="auth-field">
                <span className="auth-label">Full name</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="auth-input"
                  required
                />
              </label>
            )}

            <label className="auth-field">
              <span className="auth-label">Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="auth-input"
                required
              />
            </label>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="auth-password" className="auth-label">
                  Password
                </label>
                {isSignin && (
                  <span className="auth-label-note">At least 8 characters</span>
                )}
              </div>
              <div className="auth-password">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete={isSignin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="auth-input auth-input--password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="auth-eye"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {!isSignin && (
              <>
                <div className="auth-field">
                  <label htmlFor="auth-confirm-password" className="auth-label">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="auth-input"
                    required
                  />
                </div>
                <p className="auth-hint">
                  Use at least 8 characters with an uppercase letter, a lowercase
                  letter, and a number.
                </p>
              </>
            )}

            <button type="submit" disabled={loading} className="auth-submit">
              <span>
                {loading
                  ? "Please wait..."
                  : isSignin
                    ? "Sign in"
                    : "Create account"}
              </span>
              {!loading && <ArrowRightIcon className="h-4 w-4" />}
            </button>
          </form>

          <p className="auth-panel__foot">
            {isSignin ? "New to Ascend?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => switchMode(isSignin ? "signup" : "signin")}
            >
              {isSignin ? "Create an account" : "Sign in instead"}
            </button>
          </p>
        </div>

        <div className="auth-panel__meta">
          <span>© 2026 Ascend</span>
          <span>Secure email and password</span>
        </div>
      </main>
    </div>
  );
}
