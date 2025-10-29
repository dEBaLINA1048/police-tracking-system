// backend/routes/officer.js
const express = require("express");
const router = express.Router();
const officerController = require("../controllers/officerController");

// ✅ Test route
router.get("/test", (req, res) => {
  res.send("👮 Officer routes are working correctly!");
});

// ✅ Update officer duty (Start / End / Continuous live updates)
router.patch("/duty", officerController.updateDutyStatus);

// ✅ Get officer duty status by user_id
router.get("/:id", officerController.getOfficerStatus);

module.exports = router;
