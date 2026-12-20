const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DetailPesanan = sequelize.define(
  'DetailPesanan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    beratKg: { type: DataTypes.DECIMAL(8, 2), allowNull: false },
    subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  },
  { tableName: 'detail_pesanan', underscored: true, timestamps: false }
);

module.exports = DetailPesanan;