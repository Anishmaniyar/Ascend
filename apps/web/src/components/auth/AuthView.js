"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
} from "@/components/ui/icons";
import { loginRequest, registerRequest } from "@/lib/auth/session";
import AuthShell from "./AuthShell";
import { COPY, ROUTES } from "./auth-copy";

export default function AuthView({ initialMode = "signin", variant = "learner" }) {
  const router = useRouter();
  const isAdmin = variant === "admin";
  const copy = COPY[variant] || COPY.learner;
  const routes = ROUTES[variant] || ROUTES.learner;

  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const isSignin = isAdmin ? true : mode === "signin";
  const PortalIcon = isAdmin ? ShieldCheck : GraduationCap;
  const AlternateIcon = isAdmin ? GraduationCap : ShieldCheck;

  function switchMode(nextMode) {
    if (isAdmin && nextMode === "signup") {
      router.push("/register");
      return;
    }
    setMode(nextMode);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isSignin) {
        await loginRequest(email, password);
        window.location.href = routes.home;
      } else {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        await registerRequest(name, email, password);
        setSuccess(copy.signup.success);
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
    <AuthShell variant={variant} copy={copy}>
      <div className="auth-intro">
        <span className="auth-portal-pill">
          <PortalIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
          {copy.portal}
        </span>

        <div
          className="auth-mode-tabs"
          role="tablist"
          aria-label="Authentication"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isSignin}
            onClick={() => switchMode("signin")}
            className={`auth-mode-tab${isSignin ? " is-active" : ""}`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isSignin}
            onClick={() => switchMode("signup")}
            className={`auth-mode-tab${!isSignin ? " is-active" : ""}`}
          >
            Sign up
          </button>
        </div>
      </div>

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
            <span className="auth-field__label">Full name</span>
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
          <span className="auth-field__label">Email address</span>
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
          <div className="auth-field__row">
            <label htmlFor="auth-password" className="auth-field__label">
              Password
            </label>
            {!isSignin && (
              <span className="auth-field__note">At least 8 characters</span>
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
            <label className="auth-field">
              <span className="auth-field__label">Confirm password</span>
              <input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className="auth-input"
                required
              />
            </label>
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
                ? copy.signin.submit
                : copy.signup.submit}
          </span>
          {!loading && <ArrowRightIcon className="h-4 w-4" />}
        </button>
      </form>

      <div className="auth-divider" aria-hidden="true">
        <span>or</span>
      </div>

      <Link href={routes.alternate} className="auth-altportal">
        <AlternateIcon className="h-4 w-4" strokeWidth={1.8} />
        {copy.alternateLabel}
      </Link>

      <p className="auth-switch">
        {isSignin ? copy.switch.signin.prompt : copy.switch.signup.prompt}
        <button
          type="button"
          onClick={() => switchMode(isSignin ? "signup" : "signin")}
        >
          {isSignin ? copy.switch.signin.action : copy.switch.signup.action}
        </button>
      </p>
    </AuthShell>
  );
}
