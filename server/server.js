const express = require("express");
const cors = require("cors");
const XLSX = require("xlsx");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const JWT_SECRET = "meri-seekhne-wali-secret-key-123";

const FILE = path.join(__dirname, "users.xlsx");
const app = express();

app.use(cors());
app.use(express.json());

/* ---------- Excel helpers ---------- */

// Users parhna. File na ho ya sheet na ho to khali list deta hai.
function readUsers() {
  if (!fs.existsSync(FILE)) return [];
  const wb = XLSX.readFile(FILE);
  const sheet = wb.Sheets["Users"];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet);
}

// Users likhna
function writeUsers(users) {
  const ws = XLSX.utils.json_to_sheet(users, {
    header: ["email", "password", "createdAt"],
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Users");
  XLSX.writeFile(wb, FILE);
}

// File error ko user-friendly message mein badalna
function fileErrorResponse(err, res) {
  console.error("File error:", err.code, err.message);

  if (err.code === "EBUSY" || err.code === "EPERM") {
    return res.status(503).json({
      message:
        "users.xlsx Excel mein khuli hui hai. Usay band karke dobara try karein.",
    });
  }
  return res
    .status(500)
    .json({ message: "File se data parhne/likhne mein masla aaya." });
}

/* ---------- SIGNUP ---------- */
app.post("/signup", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({ message: "Email aur password dono likhein" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password kam az kam 6 characters ka ho" });
    }

    let users;
    try {
      users = readUsers();
    } catch (err) {
      return fileErrorResponse(err, res);
    }

    if (users.find((u) => u.email === email)) {
      return res.status(409).json({
        message: "Is email se account pehle se mojood hai. Login karein.",
      });
    }

    const hashed = await bcrypt.hash(password, 10);
    users.push({ email, password: hashed, createdAt: new Date().toISOString() });

    try {
      writeUsers(users);
    } catch (err) {
      return fileErrorResponse(err, res);
    }

    res.json({ message: "Account ban gaya! Ab login karein." });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server mein koi masla aa gaya." });
  }
});

/* /* ---------- LOGIN ---------- */
app.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    let users;
    try {
      users = readUsers();
    } catch (err) {
      return fileErrorResponse(err, res);
    }

    const user = users.find((u) => u.email === email);
    if (!user) {
      return res
        .status(404)
        .json({ message: "Account nahi mila. Pehle signup karein." });
    }

    const ok = await bcrypt.compare(password, String(user.password));
    if (!ok) {
      return res.status(401).json({ message: "Password galat hai" });
    }

    const token = jwt.sign({ email: user.email }, JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({ message: "Login kamyab!", email: user.email, token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server mein koi masla aa gaya." });
  }
});

/* ---------- Token check (middleware) ---------- */
function authRequired(req, res, next) {
  // Frontend header mein bhejega: Authorization: Bearer <token>
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Token nahi mila. Pehle login karein." });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET); // galat ya expire ho to error
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Token galat ya expire ho chuka hai. Dobara login karein." });
  }
}

/* ---------- Protected route ---------- */
app.get("/me", authRequired, (req, res) => {
  res.json({ email: req.user.email });
});

/* ---------- Crash protection ---------- */

// Express ke andar koi bhi unhandled error aaye to server crash nahi hoga
app.use((err, req, res, next) => {
  console.error("Unhandled route error:", err);
  res.status(500).json({ message: "Server mein koi masla aa gaya." });
});

// Aakhri safety net: process crash hone se rokta hai
process.on("uncaughtException", (err) => {
  console.error("uncaughtException:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("unhandledRejection:", err);
});

// Aakhri safety net: process crash hone se rokta hai
process.on("uncaughtException", (err) => {
  console.error("uncaughtException:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("unhandledRejection:", err);
});

const PORT = 5000;

const server = app.listen(PORT, () =>
  console.log(`Server chal raha hai: http://localhost:${PORT}`)
);

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} pehle se use mein hai. Purana server band karein.`);
  } else {
    console.error("Server start nahi hua:", err);
  }
  process.exit(1);
});