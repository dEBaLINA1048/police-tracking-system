// ---------------------------
// ✅ IMPORT DEPENDENCIES
// ---------------------------
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const pool = require("./db/db");

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// ---------------------------
// ✅ MIDDLEWARE SETUP
// ---------------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images and files if any
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------------------------
// ✅ ROUTE IMPORTS
// ---------------------------
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const officerRoutes = require("./routes/officer");
const incidentRoutes = require("./routes/incident");

// ---------------------------
// ✅ ROUTE USAGE
// ---------------------------
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/officer", officerRoutes);
app.use("/api/incidents", incidentRoutes);

// ---------------------------
// ✅ ROOT ROUTE (TEST ENDPOINT)
// ---------------------------
app.get("/", (req, res) => {
  res.send("🚓 Police Tracker API is running successfully!");
});

// ---------------------------
// ✅ START SERVER
// ---------------------------
const PORT = process.env.PORT || 5000;

// Allow 0.0.0.0 for access from any device on LAN
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
