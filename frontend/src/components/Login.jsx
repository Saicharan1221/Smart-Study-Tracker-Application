
import { useState } from "react";
import "./Auth.css";

function Login({ onSwitch, onSubmit }) {

  const [form, setForm] = useState({
    email: "",
    password: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await onSubmit(form);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to log in."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-container">

      <div className="auth-card">

        <div className="auth-logo">S</div>

        <h1>Welcome Back!</h1>

        <p className="auth-subtitle">
          Sign in to continue your learning journey.
        </p>

        <form onSubmit={handleSubmit}>

          {errorMessage && (
            <p className="auth-message auth-message-error" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="auth-group">
            <label>Email Address</label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-group">
            <label>Password</label>

            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign In"}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account?

          <button type="button" onClick={onSwitch}>
            Sign Up
          </button>
        </p>

      </div>

    </div>
  );
}

export default Login;
