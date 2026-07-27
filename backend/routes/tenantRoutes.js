const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const { handleValidationErrors } = require('../middleware/validate');
const { addTenantRules, updateTenantRules, checkoutTenantRules, addDocumentsRules } = require('../validators/tenantValidator');
const { tenantDocumentFields, handleUploadErrors } = require('../middleware/upload');

router.post(
  '/',
  tenantDocumentFields,
  handleUploadErrors,
  addTenantRules,
  handleValidationErrors,
  tenantController.addTenant
);

router.put(
  '/:id',
  updateTenantRules,
  handleValidationErrors,
  tenantController.updateTenant
);

router.post(
  '/:id/documents',
  tenantDocumentFields,
  handleUploadErrors,
  addDocumentsRules,
  handleValidationErrors,
  tenantController.addDocuments
);

router.post('/:id/checkout', checkoutTenantRules, handleValidationErrors, tenantController.checkoutTenant);
router.get('/room/:roomId/history', tenantController.getRoomHistory);
router.get('/:id', tenantController.getTenantById);

module.exports = router;
