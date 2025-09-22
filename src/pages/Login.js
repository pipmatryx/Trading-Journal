// src/pages/Login.js
import React, { useState } from "react";
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // Persist login across browser sessions
      await setPersistence(auth, browserLocalPersistence);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // Restrict to your Gmail only
      if (userCredential.user.email !== "yourgmail@gmail.com") {
        setError("Access denied. Use your registered email.");
        return;
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.header}>Pipmatryx</h1>
        <p style={styles.subHeader}>Trade Journal Login</p>
        <form onSubmit={handleLogin} style={styles.form}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />
          <button type="submit" style={styles.button}>Login</button>
        </form>
        {error && <p style={styles.error}>{error}</p>}
      </div>
      <footer style={styles.footer}>
        &copy; {new Date().getFullYear()} Pipmatryx | All rights reserved
      </footer>
    </div>
  );
};

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f0f0f, #1a1a1a)",
    fontFamily: "'Roboto', sans-serif",
    padding: "20px",
  },
  card: {
    backgroundColor: "#1c1c1c",
    padding: "50px 30px",
    borderRadius: "16px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.7)",
    width: "100%",
    maxWidth: "400px",
    textAlign: "center",
  },
  header: { margin: 0, fontSize: "36px", color: "#00ff99", letterSpacing: "2px" },
  subHeader: { margin: "10px 0 30px", fontSize: "16px", color: "#aaa" },
  form: { display: "flex", flexDirection: "column", gap: "18px" },
  input: {
    padding: "14px",
    borderRadius: "8px",
    border: "none",
    outline: "none",
    fontSize: "15px",
    backgroundColor: "#2a2a2a",
    color: "#fff",
  },
  button: {
    padding: "14px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#00ff99",
    color: "#000",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
  },
  error: { marginTop: "15px", color: "#ff4d4d", fontSize: "14px" },
  footer: { marginTop: "30px", color: "#555", fontSize: "12px" },
};

export default Login;

