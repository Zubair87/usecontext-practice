import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const API = "http://localhost:5000";
const USERS_API = "https://dummyjson.com/users?limit=30";

/* ---------- Login / Signup form ---------- */
function AuthForm({ title, buttonText, endpoint, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      setIsError(!res.ok);
      setMessage(data.message || (res.ok ? "Kamyab!" : "Kuch masla aaya"));

      if (res.ok) {
        setPassword("");
        if (onSuccess) onSuccess(data.email);
      }
    } catch {
      setIsError(true);
      setMessage("Server se connection nahi ho raha. Backend chal raha hai?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={styles.card}>
      <h2>{title}</h2>

      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={styles.input}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={styles.input}
        required
      />

      <button type="submit" disabled={loading} style={styles.button}>
        {loading ? "Intezar..." : buttonText}
      </button>

      {message && (
        <p style={{ color: isError ? "crimson" : "green" }}>{message}</p>
      )}
    </form>
  );
}

/* ---------- Dashboard ---------- */
function Dashboard() {
  const { user, logout } = useAuth(); // props ki jagah Context se
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(USERS_API, { signal: controller.signal });
        if (!res.ok) throw new Error(`API error (${res.status})`);
        const data = await res.json();
        setUsers(data.users || []);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError("Users load nahi ho sake: " + err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadUsers();
    return () => controller.abort();
  }, [reloadKey]);

  const filtered = users.filter((u) =>
    `${u.firstName} ${u.lastName} ${u.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div style={styles.dashboard}>
      <div style={styles.topBar}>
        <span>
          Welcome, <b>{user}</b>
        </span>
        <button onClick={logout} style={styles.button}>
          Logout
        </button>
      </div>

      <h2>Users ({filtered.length})</h2>

      <input
        placeholder="Naam ya email se search karein"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ ...styles.input, width: "100%", boxSizing: "border-box" }}
      />

      {loading && <p>Loading...</p>}

      {error && (
        <div>
          <p style={{ color: "crimson" }}>{error}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            style={styles.button}
          >
            Dobara try karein
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && <p>Koi user nahi mila</p>}

      <div style={styles.grid}>
        {filtered.map((u) => (
          <div key={u.id} style={styles.userCard}>
            <img src={u.image} alt={u.firstName} width={70} height={70} />
            <h4 style={{ margin: "8px 0 2px" }}>
              {u.firstName} {u.lastName}
            </h4>
            <small>{u.email}</small>
            <small>{u.phone}</small>
            <small>
              {u.company?.title} at {u.company?.name}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- App ---------- */
function App() {
  const { user, login } = useAuth();

  if (user) return <Dashboard />;

  return (
    <div style={styles.page}>
      <AuthForm
        title="Login"
        buttonText="Login"
        endpoint="/login"
        onSuccess={login}
      />
      <hr style={{ width: "100%", maxWidth: 320 }} />
      <AuthForm title="Sign Up" buttonText="Account banayein" endpoint="/signup" />
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20,
    padding: 30,
    fontFamily: "sans-serif",
  },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    width: "100%",
    maxWidth: 320,
  },
  input: { padding: 10, fontSize: 16 },
  button: { padding: 10, fontSize: 16, cursor: "pointer" },
  dashboard: {
    maxWidth: 900,
    margin: "0 auto",
    padding: 30,
    fontFamily: "sans-serif",
  },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: 16,
    marginTop: 20,
  },
  userCard: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: 14,
    border: "1px solid #ccc",
    borderRadius: 8,
  },
};

export default App;