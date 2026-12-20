const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Layanan = sequelize.define(
  'Layanan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    namaLayanan: { type: DataTypes.STRING(100), allowNull: false },
    hargaPerKg: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  { tableName: 'layanan', underscored: true, timestamps: false }
);

module.exports = Layanan;