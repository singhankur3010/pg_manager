require('dotenv').config();
const { sequelize, Room } = require('../models');

// Pulls defaults from .env so you can change DEFAULT_RENT and
// DEFAULT_RATE_PER_UNIT and simply re-run `npm run seed` to apply.
const DEFAULT_RENT = Number(process.env.DEFAULT_RENT) || 6000;
const DEFAULT_RATE = Number(process.env.DEFAULT_RATE_PER_UNIT) || 8;

// Room ranges for the property.
// All rooms share the same rent and rate, driven by .env defaults.
// Ground floor: 001-009 | 1st floor: 101-113 | 2nd floor: 201-213 | 3rd floor: 301-313
function buildRoomList() {
  const rooms = [];

  const ranges = [
    { floor: 'Ground Floor', prefix: 0, start: 1, end: 9 },
    { floor: '1st Floor',    prefix: 1, start: 1, end: 13 },
    { floor: '2nd Floor',    prefix: 2, start: 1, end: 13 },
    { floor: '3rd Floor',    prefix: 3, start: 1, end: 13 }
  ];

  ranges.forEach(({ floor, prefix, start, end }) => {
    for (let i = start; i <= end; i++) {
      const roomNumber = `${prefix}${String(i).padStart(2, '0')}`;
      rooms.push({
        room_number: roomNumber,
        floor,
        rent: DEFAULT_RENT,
        rate_per_unit: DEFAULT_RATE
      });
    }
  });

  return rooms;
}

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // creates tables if they don't exist

    const rooms = buildRoomList();
    let created = 0;
    let updated = 0;

    for (const roomData of rooms) {
      const [room, wasCreated] = await Room.findOrCreate({
        where: { room_number: roomData.room_number },
        defaults: roomData
      });

      if (wasCreated) {
        created++;
      } else {
        // Update rent and rate if they differ from the current env defaults
        const changed =
          parseFloat(room.rent) !== DEFAULT_RENT ||
          parseFloat(room.rate_per_unit) !== DEFAULT_RATE;

        if (changed) {
          await room.update({ rent: DEFAULT_RENT, rate_per_unit: DEFAULT_RATE });
          updated++;
        }
      }
    }

    console.log(
      `Seed complete — ${created} new room(s) created, ${updated} existing room(s) updated` +
      ` (rent=Rs.${DEFAULT_RENT}, rate=Rs.${DEFAULT_RATE}/unit) out of ${rooms.length} total.`
    );
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
