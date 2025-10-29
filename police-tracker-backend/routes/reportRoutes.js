// routes/reportRoutes.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware'); // if reporting requires auth; remove if public
const upload = require('../middleware/uploadMiddleware'); // should export multer instance or middleware
const { reportIncident, getAllIncidents } = require('../controllers/incidentController');

// POST /api/report or /api/incidents/report
// field name used for file is 'media' or 'photo' — match with controller (we used 'media' earlier)
router.post('/report', authMiddleware, upload.single('media'), reportIncident);

// optional: admin endpoint to see all incidents
router.get('/', authMiddleware, getAllIncidents);

module.exports = router;
