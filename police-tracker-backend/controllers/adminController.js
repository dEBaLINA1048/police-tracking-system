const pool = require("../db/db");

// ✅ Get all officers
const getAllOfficers = async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name, email, status, latitude, longitude FROM users WHERE role = 'officer'");
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching officers:", err);
    res.status(500).json({ error: "Failed to fetch officers" });
  }
};

// ✅ Change officer duty status (on_duty / off_duty)
const updateOfficerStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["on_duty", "off_duty"].includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }

  try {
    const result = await pool.query(
      "UPDATE users SET status = $1 WHERE id = $2 AND role = 'officer' RETURNING id, name, email, status",
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Officer not found" });
    }

    res.json({
      message: `Officer status updated to '${status}'`,
      officer: result.rows[0],
    });
  } catch (err) {
    console.error("Error updating officer status:", err);
    res.status(500).json({ error: "Failed to update officer status" });
  }
};


// ✅ Get all incidents
const getAllIncidents = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM incidents ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching incidents:", err);
    res.status(500).json({ error: "Failed to fetch incidents" });
  }
};

// ✅ Assign officer manually to an incident
const assignOfficer = async (req, res) => {
  const { incidentId, officerId } = req.body;

  try {
    const incident = await pool.query("SELECT * FROM incidents WHERE id = $1", [incidentId]);
    if (incident.rowCount === 0) {
      return res.status(404).json({ message: "Incident not found" });
    }

    const officer = await pool.query("SELECT * FROM users WHERE id = $1 AND role = 'officer'", [officerId]);
    if (officer.rowCount === 0) {
      return res.status(404).json({ message: "Officer not found" });
    }

    await pool.query("UPDATE incidents SET assigned_officer_id = $1, status = 'Assigned' WHERE id = $2", [officerId, incidentId]);

    res.json({ message: `Incident assigned to officer ${officer.rows[0].name}` });
  } catch (err) {
    console.error("Error assigning officer:", err);
    res.status(500).json({ error: "Failed to assign officer" });
  }
};

module.exports = {
  getAllOfficers,
  updateOfficerStatus,
  getAllIncidents,
  assignOfficer,
};
