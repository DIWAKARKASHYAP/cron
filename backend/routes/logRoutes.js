const express = require('express');
const logController = require('../controllers/logController');

const router = express.Router();

router.get('/', logController.listLogs);
router.delete('/', logController.clearLogs);

module.exports = router;
