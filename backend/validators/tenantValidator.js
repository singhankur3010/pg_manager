const { body, param } = require('express-validator');
const { Room } = require('../models');
const { MAX_AADHAAR_FILES, MAX_SECURITY_RECEIPT_FILES } = require('../config/uploadConfig');

const addTenantRules = [
  body('room_id')
    .notEmpty().withMessage('Room is required')
    .bail()
    .isInt({ gt: 0 }).withMessage('Invalid room selected')
    .bail()
    .custom(async (value) => {
      const room = await Room.findByPk(value);
      if (!room) throw new Error('Selected room does not exist');
      return true;
    }),

  body('move_in_date')
    .notEmpty().withMessage('Move-in date is required')
    .isISO8601().withMessage('Move-in date must be a valid date')
    .toDate(),

  body('initial_meter_reading')
    .notEmpty().withMessage('Starting meter reading is required')
    .bail()
    .isFloat({ min: 0 }).withMessage('Starting meter reading must be 0 or a positive number'),

  body().custom((_, { req }) => {
    // Parse residents array or single resident
    let residents = req.body.residents;
    if (typeof residents === 'string') {
      try {
        residents = JSON.parse(residents);
      } catch (e) {
        throw new Error('Invalid residents payload format');
      }
    }
    if (!Array.isArray(residents)) {
      residents = [
        {
          name: req.body.name,
          phone: req.body.phone,
          email: req.body.email,
          id_proof_number: req.body.id_proof_number,
          address: req.body.address
        }
      ];
    }

    if (!residents.length || residents.length > 3) {
      throw new Error('You must provide between 1 and 3 residents');
    }

    for (let i = 0; i < residents.length; i++) {
      const r = residents[i];
      if (!r.name || !r.name.trim() || r.name.trim().length < 2 || r.name.trim().length > 100) {
        throw new Error(`Resident ${i + 1} name must be between 2 and 100 characters`);
      }
      if (!/^[A-Za-z\s.'-]+$/.test(r.name.trim())) {
        throw new Error(`Resident ${i + 1} name contains invalid characters`);
      }
      if (!r.phone || !/^[6-9]\d{9}$/.test(r.phone.trim())) {
        throw new Error(`Resident ${i + 1} phone must be a valid 10-digit Indian mobile number`);
      }
      if (r.email && r.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) {
        throw new Error(`Resident ${i + 1} email address is invalid`);
      }
    }

    const files = req.files || {};
    const aadhaarCount = (files.aadhaar || []).length;
    const receiptCount = (files.security_receipt || []).length;

    if (aadhaarCount < 1) {
      throw new Error('At least 1 Aadhaar card file is required');
    }
    if (aadhaarCount > MAX_AADHAAR_FILES) {
      throw new Error(`You can upload at most ${MAX_AADHAAR_FILES} Aadhaar card files`);
    }
    if (receiptCount > MAX_SECURITY_RECEIPT_FILES) {
      throw new Error(`You can upload at most ${MAX_SECURITY_RECEIPT_FILES} security receipt file`);
    }
    return true;
  })
];

const updateTenantRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid resident id'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[A-Za-z\s.'-]+$/).withMessage('Name can only contain letters and spaces'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail().withMessage('Enter a valid email address')
    .isLength({ max: 100 }).withMessage('Email must be 100 characters or fewer'),
  body('id_proof_number')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 50 }).withMessage('ID proof number must be 50 characters or fewer'),
  body('address')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 }).withMessage('Address must be 500 characters or fewer')
];

const checkoutTenantRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid resident id'),
  body('move_out_date').optional().isISO8601().withMessage('Move-out date must be a valid date')
];

const addDocumentsRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid resident id')
];

module.exports = { addTenantRules, updateTenantRules, checkoutTenantRules, addDocumentsRules };
