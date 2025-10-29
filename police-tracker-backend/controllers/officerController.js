// backend/controllers/officerController.js
const pool = require("../db/db");

// ✅ Update officer duty status (Start / End / Continuous updates)
exports.updateDutyStatus = async (req, res) => {
  try {
    const officer_user_id = req.body.officer_id || req.body.id; // user_id from frontend
    const { status, latitude, longitude } = req.body;

    if (!officer_user_id) {
      return res.status(400).json({ error: "officer_id (user_id) is required." });
    }

    console.log("🚓 Updating officer duty:", {
      officer_user_id,
      status,
      latitude,
      longitude,
    });

    // ✅ Build dynamic query (if coordinates are sent, update them too)
    let query, values;

    if (latitude && longitude) {
      query = `
        UPDATE officers
        SET 
          status = COALESCE($1, status),
          latitude = $2,
          longitude = $3,
          updated_at = NOW()
        WHERE user_id = $4
        RETURNING id, user_id, name, status, latitude, longitude;
      `;
      values = [status, latitude, longitude, officer_user_id];
    } else {
      query = `
        UPDATE officers
        SET 
          status = $1,
          updated_at = NOW()
        WHERE user_id = $2
        RETURNING id, user_id, name, status;
      `;
      values = [status, officer_user_id];
    }

    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Officer not found." });
    }

    const updatedOfficer = result.rows[0];
    console.log("✅ Officer status/location updated:", updatedOfficer);

    res.json({
      message: `✅ Duty status updated to "${updatedOfficer.status}" successfully.`,
      officer: updatedOfficer,
    });
  } catch (err) {
    console.error("❌ Error updating duty status:", err);
    res.status(500).json({ error: "Server error while updating duty status." });
  }
};

// ✅ Get current officer duty status (by user_id)
exports.getOfficerStatus = async (req, res) => {
  try {
    const { id } = req.params; // user_id from frontend

    const result = await pool.query(
      `
      SELECT id, user_id, name, status, latitude, longitude 
      FROM officers 
      WHERE user_id = $1
      `,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Officer not found." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching officer status:", err);
    res.status(500).json({ error: "Server error while fetching officer status." });
  }
};
