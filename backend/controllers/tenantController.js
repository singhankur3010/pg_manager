const fs = require('fs');
const path = require('path');
const { Room, Tenant, ElectricityBill, TenantDocument } = require('../models');
const { UPLOAD_ROOT, DOCUMENT_TYPES } = require('../config/uploadConfig');

// Writes the in-memory files multer collected to disk under a folder keyed by
// the tenant's own id, then records each one as a TenantDocument row. Kept as
// a standalone helper so both tenant-creation and later "add more documents"
// flows can reuse the exact same storage logic.
async function persistTenantDocuments(tenantId, files) {
  if (!files) return [];

  const tenantDir = path.join(UPLOAD_ROOT, 'tenants', String(tenantId));
  fs.mkdirSync(tenantDir, { recursive: true });

  const jobs = [];

  (files.aadhaar || []).forEach((file) => {
    jobs.push({ file, document_type: DOCUMENT_TYPES.AADHAAR });
  });
  (files.security_receipt || []).forEach((file) => {
    jobs.push({ file, document_type: DOCUMENT_TYPES.SECURITY_RECEIPT });
  });

  const created = [];
  for (const { file, document_type } of jobs) {
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
    const absolutePath = path.join(tenantDir, safeName);
    fs.writeFileSync(absolutePath, file.buffer);

    const relativePath = path.relative(UPLOAD_ROOT, absolutePath);
    const doc = await TenantDocument.create({
      tenant_id: tenantId,
      document_type,
      original_name: file.originalname,
      stored_path: relativePath,
      mime_type: file.mimetype,
      size_bytes: file.size
    });
    created.push(doc);
  }

  return created;
}

// POST /api/tenants - move new resident(s) (up to 3) into a room.
exports.addTenant = async (req, res) => {
  try {
    let {
      room_id,
      move_in_date,
      initial_meter_reading,
      residents: rawResidents,
      name,
      phone,
      email,
      id_proof_number,
      address
    } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    let residentList = [];
    if (typeof rawResidents === 'string') {
      try {
        residentList = JSON.parse(rawResidents);
      } catch (e) {}
    } else if (Array.isArray(rawResidents)) {
      residentList = rawResidents;
    }

    if (!residentList || !residentList.length) {
      residentList = [{ name, phone, email, id_proof_number, address }];
    }

    const existingActiveCount = await Tenant.count({ where: { room_id, is_active: true } });
    if (existingActiveCount + residentList.length > 3) {
      return res.status(400).json({
        success: false,
        message: `This room currently has ${existingActiveCount} active resident(s). Adding ${residentList.length} more exceeds the maximum limit of 3 residents per room.`
      });
    }

    const createdTenants = [];
    for (const resData of residentList) {
      const tenant = await Tenant.create({
        room_id,
        name: resData.name.trim(),
        phone: resData.phone.trim(),
        email: resData.email ? resData.email.trim() : null,
        id_proof_number: resData.id_proof_number ? resData.id_proof_number.trim() : null,
        address: resData.address ? resData.address.trim() : null,
        move_in_date,
        initial_meter_reading: initial_meter_reading || 0,
        is_active: true
      });
      createdTenants.push(tenant);
    }

    if (createdTenants.length > 0 && req.files) {
      await persistTenantDocuments(createdTenants[0].id, req.files);
    }

    room.status = 'occupied';
    await room.save();

    const withDocuments = await Tenant.findAll({
      where: { room_id, is_active: true },
      include: [{ association: 'documents' }]
    });

    res.status(201).json({
      success: true,
      message: `${createdTenants.length} resident(s) added to room ${room.room_number}`,
      data: withDocuments
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to add resident', error: err.message });
  }
};

// PUT /api/tenants/:id - update an existing resident's details
exports.updateTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Resident not found' });
    }

    const { name, phone, email, id_proof_number, address } = req.body;
    if (name !== undefined) tenant.name = name.trim();
    if (phone !== undefined) tenant.phone = phone.trim();
    if (email !== undefined) tenant.email = email ? email.trim() : null;
    if (id_proof_number !== undefined) tenant.id_proof_number = id_proof_number ? id_proof_number.trim() : null;
    if (address !== undefined) tenant.address = address ? address.trim() : null;

    await tenant.save();

    const withDocs = await Tenant.findByPk(tenant.id, {
      include: [{ association: 'documents' }]
    });

    res.json({ success: true, message: 'Resident details updated', data: withDocs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update resident', error: err.message });
  }
};

// POST /api/tenants/:id/documents - attach more documents to an existing tenant
exports.addDocuments = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    const existingAadhaar = await TenantDocument.count({
      where: { tenant_id: tenant.id, document_type: DOCUMENT_TYPES.AADHAAR }
    });
    const existingReceipt = await TenantDocument.count({
      where: { tenant_id: tenant.id, document_type: DOCUMENT_TYPES.SECURITY_RECEIPT }
    });

    const incomingAadhaar = (req.files?.aadhaar || []).length;
    const incomingReceipt = (req.files?.security_receipt || []).length;

    if (existingAadhaar + incomingAadhaar > 3) {
      return res.status(400).json({ success: false, message: 'This resident already has 3 Aadhaar documents on file' });
    }
    if (existingReceipt + incomingReceipt > 1) {
      return res.status(400).json({ success: false, message: 'This resident already has a security receipt on file' });
    }

    const created = await persistTenantDocuments(tenant.id, req.files);
    res.status(201).json({ success: true, message: 'Documents uploaded', data: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to upload documents', error: err.message });
  }
};

// POST /api/tenants/:id/checkout - move a resident out
exports.checkoutTenant = async (req, res) => {
  try {
    const { move_out_date } = req.body;
    const tenant = await Tenant.findByPk(req.params.id);

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Resident not found' });
    }
    if (!tenant.is_active) {
      return res.status(400).json({ success: false, message: 'Resident has already moved out' });
    }

    tenant.is_active = false;
    tenant.move_out_date = move_out_date || new Date().toISOString().slice(0, 10);
    await tenant.save();

    const activeRemaining = await Tenant.count({
      where: { room_id: tenant.room_id, is_active: true }
    });

    if (activeRemaining === 0) {
      const room = await Room.findByPk(tenant.room_id);
      if (room) {
        room.status = 'vacant';
        await room.save();
      }
    }

    res.json({ success: true, message: 'Resident checked out', data: tenant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to check out resident', error: err.message });
  }
};

// GET /api/tenants/:id - single tenant with their bill history and documents
exports.getTenantById = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id, {
      include: [
        { model: Room, as: 'room', attributes: ['id', 'room_number', 'floor'] },
        { model: ElectricityBill, as: 'bills', order: [['reading_date', 'DESC']] },
        { association: 'documents' }
      ]
    });

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    res.json({ success: true, data: tenant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch tenant', error: err.message });
  }
};

// GET /api/tenants/room/:roomId/history - every tenant (past + current) who has stayed in a room
exports.getRoomHistory = async (req, res) => {
  try {
    const tenants = await Tenant.findAll({
      where: { room_id: req.params.roomId },
      order: [['move_in_date', 'DESC']]
    });

    res.json({ success: true, data: tenants });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch room history', error: err.message });
  }
};
