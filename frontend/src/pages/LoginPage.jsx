import { useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client.js";

const LoginPage = () => {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const payload =
      mode === "register"
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };

    try {
      const { data } = await client.post(`/api/auth/${mode}`, payload);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo iniciar sesion");
    }
  };

  return (
    <div className="app-shell theme-landing">
      <header className="topbar topbar-centered">
        <div className="topbar-title">Programa VCR8X8</div>
      </header>

      <main className="page-content center">
        <div className="login-panel">
          <h1>Acceso</h1>
          <div className="mode-tabs">
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
              type="button"
            >
              Usuario
            </button>
            <button
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
              type="button"
            >
              Registro
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <label>
                Nombre
                <input name="name" value={form.name} onChange={handleChange} />
              </label>
            )}
            <label>
              Email
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="button primary" type="submit">
              {mode === "login" ? "Entrar" : "Crear cuenta"}
            </button>
          </form>
        </div>
      </main>

      <div className="footerbar" />
    </div>
  );
};

export default LoginPage;
