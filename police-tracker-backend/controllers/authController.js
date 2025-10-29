// backend/controllers/authController.js
const pool = require("../db/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ✅ SIGNUP CONTROLLER
exports.signup = async (req, res) => {
  const { name, email, password, role } = req.body;

  // 👀 Debug log: see what the frontend is sending
  console.log("📥 Signup Request Body:", req.body);

  try {
    // Check if user exists
    const userExist = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    if (userExist.rows.length > 0) {
      console.log("⚠️ User already exists:", email);
      return res.status(400).json({ message: "User already exists" });
    }

    // Validate fields
    if (!name || !email || !password || !role) {
      console.log("⚠️ Missing field in signup request");
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert into users
    const newUser = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING *",
      [name, email, hashedPassword, role]
    );

    const user = newUser.rows[0];
    console.log("✅ New user created:", user.email, "Role:", user.role);

    // ✅ If role = officer → also add to officers table
    if (role === "officer") {
      await pool.query(
        "INSERT INTO officers (user_id, name, status) VALUES ($1, $2, $3)",
        [user.id, name, "off_duty"]
      );
      console.log("👮 Officer entry created for:", user.email);
    }

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("❌ Signup Error:", err.message);
    res.status(500).json({ message: "Server error during signup" });
  }
};

// ✅ LOGIN CONTROLLER
exports.login = async (req, res) => {
  const { email, password } = req.body;

  console.log("📥 Login Request Body:", req.body);

  try {
    const userResult = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    if (userResult.rows.length === 0) {
      console.log("❌ No user found for:", email);
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const user = userResult.rows[0];

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log("❌ Invalid password for:", email);
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || "default_secret_key",
      { expiresIn: "1h" }
    );

    // If officer, fetch status
    let status = null;
    if (user.role === "officer") {
      const officer = await pool.query("SELECT status FROM officers WHERE user_id=$1", [user.id]);
      if (officer.rows.length > 0) {
        status = officer.rows[0].status;
      }
    }

    console.log("✅ Login successful for:", user.email);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status,
      },
    });
  } catch (err) {
    console.error("❌ Login Error:", err.message);
    res.status(500).json({ message: "Server error during login" });
  }
};
