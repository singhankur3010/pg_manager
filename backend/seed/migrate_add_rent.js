/**
 * migrate_add_rent.js
 * Safely adds the `rent` column to the `rooms` table if it does not already exist.
 * Run: node seed/migrate_add_rent.js
 */
require('dotenv').config();
const sequelize = require('../config/database');

async function migrate() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database.');

    const queryInterface = sequelize.getQueryInterface();
    const tableDesc = await queryInterface.describeTable('rooms');

    if (tableDesc.rent) {
      console.log('Column `rent` already exists in `rooms`. Nothing to do.');
      process.exit(0);
    }

    await sequelize.query(`
      ALTER TABLE rooms
      ADD COLUMN rent DECIMAL(10, 2) NOT NULL DEFAULT 6000
      AFTER floor;
    `);

    console.log('SUCCESS: Column `rent` added to `rooms` table with default value 6000.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    process.exit(1);
  }
}

migrate();
