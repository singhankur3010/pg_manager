const express = require('express');
const router = express.Router();
const billController = require('../controllers/billController');
const { handleValidationErrors } = require('../middleware/validate');
const { addReadingRules, meterSheetRules } = require('../validators/billValidator');

router.post('/', addReadingRules, handleValidationErrors, billController.addReading);
router.get('/meter-sheet', meterSheetRules, handleValidationErrors, billController.getMeterSheet);
router.get('/room/:roomId', billController.getBillsByRoom);
router.get('/tenant/:tenantId', billController.getBillsByTenant);

module.exports = router;
