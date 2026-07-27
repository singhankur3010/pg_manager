const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ElectricityBill = sequelize.define('ElectricityBill', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  tenant_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  reading_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  month_year: {
    type: DataTypes.STRING(7), // e.g. 2026-07
    allowNull: false
  },
  previous_reading: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  current_reading: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  units_consumed: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  rate_per_unit: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  }
}, {
  tableName: 'electricity_bills'
});

module.exports = ElectricityBill;
