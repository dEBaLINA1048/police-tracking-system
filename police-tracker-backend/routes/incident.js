// backend/routes/incident.js
const express = require("express");
const router = express.Router();
const incidentController = require("../controllers/incidentController");

// ✅ Report a new incident (auto officer assignment + optional photo)
router.post("/report", incidentController.reportIncident);

// ✅ Get all incidents (for admin/officer dashboard)
router.get("/", incidentController.getAllIncidents);

// ✅ Update (PATCH) an incident’s status
router.patch("/:id", incidentController.updateIncidentStatus);

// ✅ Get the currently assigned incident for a specific officer
router.get("/assigned/:officerId", incidentController.getAssignedIncident);

// ✅ (Optional) Manually trigger auto-assignment (admin use)
router.post("/auto-assign/:incidentId", incidentController.autoAssignOfficer);

module.exports = router;
