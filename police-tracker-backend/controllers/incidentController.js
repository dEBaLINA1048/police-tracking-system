// backend/controllers/incidentController.js
const pool = require("../db/db");
const multer = require("multer");

// ✅ Configure file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// ✅ 1️⃣ Report a new incident (with automatic nearest officer assignment)
exports.reportIncident = [
  upload.single("photo"),
  async (req, res) => {
    console.log("📥 Incoming incident report:", req.body);

    const { type, description, latitude, longitude } = req.body;
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required." });
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const insertIncidentQuery = `
        INSERT INTO incidents (type, photo_url, description, latitude, longitude, status)
        VALUES ($1, $2, $3, $4, $5, 'Pending')
        RETURNING *;
      `;
      const { rows } = await client.query(insertIncidentQuery, [
        type,
        photoUrl,
        description,
        latitude,
        longitude,
      ]);
      const incident = rows[0];

      // Find nearest ON-DUTY officer
      const nearestOfficerQuery = `
        SELECT id, name, latitude, longitude,
               earth_distance(ll_to_earth($1, $2), ll_to_earth(latitude, longitude)) AS distance
        FROM officers
        WHERE status = 'on_duty'
          AND latitude IS NOT NULL
          AND longitude IS NOT NULL
        ORDER BY distance ASC
        LIMIT 1;
      `;
      const officerRes = await client.query(nearestOfficerQuery, [latitude, longitude]);
      const nearestOfficer = officerRes.rows[0];

      // Assign officer if found
      if (nearestOfficer) {
        await client.query(
          `UPDATE incidents
           SET assigned_officer_id = $1,
               status = 'Assigned',
               assigned_at = NOW()
           WHERE id = $2`,
          [nearestOfficer.id, incident.id]
        );

        await client.query(
          `UPDATE officers
           SET current_incident_id = $1
           WHERE id = $2`,
          [incident.id, nearestOfficer.id]
        );

        // Add Google Maps direction URL
        incident.direction_url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
      }

      await client.query("COMMIT");

      res.json({
        message: nearestOfficer
          ? `🚓 Incident assigned to Officer ${nearestOfficer.name}`
          : "🚨 Incident reported — no on-duty officer available currently",
        incident: {
          ...incident,
          assigned_officer_id: nearestOfficer ? nearestOfficer.id : null,
          officer_name: nearestOfficer ? nearestOfficer.name : null,
          direction_url: incident.direction_url || null,
        },
        assignedOfficer: nearestOfficer || null,
      });
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("❌ Error in reportIncident:", err);
      res.status(500).json({ error: "Server error while reporting incident." });
    } finally {
      client.release();
    }
  },
];

// ✅ 2️⃣ Get all incidents (for admin/officer dashboard)
exports.getAllIncidents = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT i.*, o.name AS officer_name
      FROM incidents i
      LEFT JOIN officers o ON i.assigned_officer_id = o.id
      ORDER BY i.id DESC;
    `);

    // Add Google Maps direction URL for all incidents
    const updatedRows = rows.map((inc) => ({
      ...inc,
      direction_url: `https://www.google.com/maps/dir/?api=1&destination=${inc.latitude},${inc.longitude}`,
    }));

    res.json(updatedRows);
  } catch (err) {
    console.error("❌ Error fetching incidents:", err);
    res.status(500).json({ error: "Server error while fetching incidents." });
  }
};

// ✅ 3️⃣ Officer can fetch their currently assigned incident
exports.getAssignedIncident = async (req, res) => {
  const { officerId } = req.params;

  try {
    const { rows } = await pool.query(
      `
      SELECT i.*
      FROM incidents i
      WHERE i.assigned_officer_id = $1
        AND i.status IN ('Assigned', 'In Progress')
      ORDER BY i.assigned_at DESC
      LIMIT 1;
      `,
      [officerId]
    );

    if (rows.length === 0) {
      return res.json({});
    }

    const incident = rows[0];
    incident.direction_url = `https://www.google.com/maps/dir/?api=1&destination=${incident.latitude},${incident.longitude}`;

    res.json(incident);
  } catch (err) {
    console.error("❌ Error fetching assigned incident:", err);
    res.status(500).json({ error: "Server error fetching assigned incident." });
  }
};

// ✅ 4️⃣ Admin (or backend) can trigger auto assignment manually
exports.autoAssignOfficer = async (req, res) => {
  const { incidentId } = req.params;

  try {
    const incidentRes = await pool.query(
      "SELECT id, latitude, longitude FROM incidents WHERE id = $1",
      [incidentId]
    );
    const incident = incidentRes.rows[0];
    if (!incident) return res.status(404).json({ error: "Incident not found." });

    // Find nearest ON-DUTY officer
    const officerRes = await pool.query(
      `
      SELECT id, name, latitude, longitude,
             earth_distance(ll_to_earth($1, $2), ll_to_earth(latitude, longitude)) AS distance
      FROM officers
      WHERE status = 'on_duty'
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
      ORDER BY distance ASC
      LIMIT 1;
      `,
      [incident.latitude, incident.longitude]
    );

    const nearestOfficer = officerRes.rows[0];
    if (!nearestOfficer) {
      return res.status(200).json({ message: "🚨 No available officer found." });
    }

    await pool.query(
      `UPDATE incidents
       SET assigned_officer_id = $1, status = 'Assigned', assigned_at = NOW()
       WHERE id = $2`,
      [nearestOfficer.id, incident.id]
    );

    await pool.query(
      `UPDATE officers
       SET current_incident_id = $1
       WHERE id = $2`,
      [incident.id, nearestOfficer.id]
    );

    res.json({
      message: `✅ Officer ${nearestOfficer.name} assigned successfully.`,
      officer: nearestOfficer,
      direction_url: `https://www.google.com/maps/dir/?api=1&destination=${incident.latitude},${incident.longitude}`,
    });
  } catch (err) {
    console.error("❌ Error in autoAssignOfficer:", err);
    res.status(500).json({ error: "Server error while assigning officer." });
  }
};

// ✅ 5️⃣ Update incident status (Officer updates progress)
exports.updateIncidentStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: "Status is required." });
  }

  try {
    const { rowCount } = await pool.query(
      `UPDATE incidents SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: "Incident not found." });
    }

    res.json({ message: `✅ Incident #${id} updated to status: ${status}` });
  } catch (err) {
    console.error("❌ Error updating incident status:", err);
    res.status(500).json({ error: "Server error while updating incident status." });
  }
};
