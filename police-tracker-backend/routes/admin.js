const express = require("express");
const router = express.Router();
const {
  getAllOfficers,
  updateOfficerStatus,
  getAllIncidents,
  assignOfficer,
} = require("../controllers/adminController");

// ✅ Simple test route (to confirm admin routes work)
router.get("/test", (req, res) => {
  res.json({ message: "✅ Admin route is working fine!" });
});

// ✅ Get all officers
router.get("/officers", getAllOfficers);

// ✅ Update officer duty status
router.patch("/officers/:id/status", updateOfficerStatus);

// ✅ Get all incidents
router.get("/incidents", getAllIncidents);

// ✅ Assign officer manually
router.post("/assign", assignOfficer);

module.exports = router;
