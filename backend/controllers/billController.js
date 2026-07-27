const { Room, Tenant, ElectricityBill } = require('../models');

// POST /api/bills - record a new meter reading for a room and auto-calculate the bill.
exports.addReading = async (req, res) => {
  try {
    const { room_id, current_reading, reading_date } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const tenant = await Tenant.findOne({ where: { room_id, is_active: true } });
    if (!tenant) {
      return res.status(400).json({
        success: false,
        message: 'This room has no active tenant to bill. Add a tenant first.'
      });
    }

    const lastBill = await ElectricityBill.findOne({
      where: { tenant_id: tenant.id },
      order: [['reading_date', 'DESC']]
    });

    const previousReading = lastBill
      ? parseFloat(lastBill.current_reading)
      : parseFloat(tenant.initial_meter_reading);

    const currentReadingNum = parseFloat(current_reading);

    if (currentReadingNum < previousReading) {
      return res.status(400).json({
        success: false,
        message: `Current reading (${currentReadingNum}) cannot be less than the previous reading (${previousReading})`
      });
    }

    const unitsConsumed = +(currentReadingNum - previousReading).toFixed(2);
    const rate = parseFloat(room.rate_per_unit);
    const amount = +(unitsConsumed * rate).toFixed(2);
    const monthYear = reading_date.slice(0, 7); // "YYYY-MM"

    const bill = await ElectricityBill.create({
      room_id,
      tenant_id: tenant.id,
      reading_date,
      month_year: monthYear,
      previous_reading: previousReading,
      current_reading: currentReadingNum,
      units_consumed: unitsConsumed,
      rate_per_unit: rate,
      amount
    });

    res.status(201).json({ success: true, message: 'Bill generated', data: bill });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to record reading', error: err.message });
  }
};

// GET /api/bills/room/:roomId - full bill history for a room (across every tenant who has lived there)
exports.getBillsByRoom = async (req, res) => {
  try {
    const bills = await ElectricityBill.findAll({
      where: { room_id: req.params.roomId },
      include: [{ model: Tenant, as: 'tenant', attributes: ['id', 'name', 'is_active'] }],
      order: [['reading_date', 'DESC']]
    });

    res.json({ success: true, data: bills });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch bills', error: err.message });
  }
};

// GET /api/bills/tenant/:tenantId - bill history for one specific tenant
exports.getBillsByTenant = async (req, res) => {
  try {
    const bills = await ElectricityBill.findAll({
      where: { tenant_id: req.params.tenantId },
      order: [['reading_date', 'DESC']]
    });

    res.json({ success: true, data: bills });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch bills', error: err.message });
  }
};

// GET /api/bills/meter-sheet - builds the data behind the monthly meter-reading
// sheet dynamically from whatever rooms currently exist in the database.
exports.getMeterSheet = async (req, res) => {
  try {
    const { month } = req.query; // optional "YYYY-MM", defaults to current month
    const targetMonth = month || new Date().toISOString().slice(0, 7);

    const rooms = await Room.findAll({
      include: [
        { model: Tenant, as: 'tenants', where: { is_active: true }, required: false }
      ],
      order: [['floor', 'ASC'], ['room_number', 'ASC']]
    });

    const rows = await Promise.all(
      rooms.map(async (roomInstance) => {
        const room = roomInstance.toJSON();
        const tenants = room.tenants || [];
        const residentNames = tenants.map((t) => t.name).join(', ');
        const residentPhones = tenants.map((t) => t.phone).join(', ');

        // Check if a bill already exists for this room in the target month
        const targetBill = await ElectricityBill.findOne({
          where: {
            room_id: room.id,
            month_year: targetMonth
          },
          order: [['reading_date', 'DESC']]
        });

        let previousReading = null;
        let currentReading = null;
        let unitsConsumed = null;
        let ratePerUnit = parseFloat(room.rate_per_unit);
        let electricityAmount = null;
        let roomRent = parseFloat(room.rent);
        let totalAmount = null;
        let alreadyBilled = false;

        if (targetBill) {
          alreadyBilled = true;
          previousReading = parseFloat(targetBill.previous_reading);
          currentReading = parseFloat(targetBill.current_reading);
          unitsConsumed = parseFloat(targetBill.units_consumed);
          ratePerUnit = parseFloat(targetBill.rate_per_unit);
          electricityAmount = parseFloat(targetBill.amount);
          totalAmount = +(roomRent + electricityAmount).toFixed(2);
        } else {
          // Find the most recent bill for this room before targetMonth
          const lastBill = await ElectricityBill.findOne({
            where: { room_id: room.id },
            order: [['reading_date', 'DESC']]
          });

          if (lastBill) {
            previousReading = parseFloat(lastBill.current_reading);
          } else if (tenants.length > 0) {
            previousReading = parseFloat(tenants[0].initial_meter_reading || 0);
          } else {
            previousReading = 0;
          }
        }

        return {
          room_id: room.id,
          room_number: room.room_number,
          floor: room.floor,
          rent: roomRent,
          rate_per_unit: ratePerUnit,
          tenant_name: residentNames || null,
          tenant_phone: residentPhones || null,
          resident_count: tenants.length,
          previous_reading: previousReading,
          current_reading: currentReading,
          units_consumed: unitsConsumed,
          electricity_amount: electricityAmount,
          total_amount: totalAmount,
          already_billed_for_target_month: alreadyBilled
        };
      })
    );

    // Group dynamically by whatever floor values actually exist in the database
    const groupedByFloor = rows.reduce((acc, row) => {
      acc[row.floor] = acc[row.floor] || [];
      acc[row.floor].push(row);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        month: targetMonth,
        total_rooms: rows.length,
        floors: groupedByFloor
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to build meter sheet', error: err.message });
  }
};
