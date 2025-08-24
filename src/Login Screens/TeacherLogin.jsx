import React, { useState } from "react";
import "./TeacherLogin.css";
import nustLogo from "../images/nust-logo.png";
import mcsLogo from "../images/mcs-logo.png";
import { useNavigate } from "react-router-dom";

function TeacherLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/advisor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_id: username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Login failed");
        return;
      }

      // ✅ Store token + role
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);

      navigate("/advisor/dashboard"); // Redirect to advisor dashboard
    } catch (err) {
      console.error("Login error:", err);
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-box teacher-theme">
        <div className="login-box-header">
          <img src={nustLogo} alt="NUST Logo" className="nust-logo" />
          <img src={mcsLogo} alt="MCS Logo" className="mcs-logo" />
        </div>

        <div className="login-header">
          <h1>Teacher Login</h1>
          <p>Sign in to your account</p>
        </div>

        {error && <p className="error-text">{error}</p>}

        <form onSubmit={handleLogin}>
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Log In</button>
        </form>
      </div>
    </div>
  );
}

export default TeacherLogin;
