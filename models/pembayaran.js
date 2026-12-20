const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pembayaran = sequelize.define(
  'Pembayaran',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    metode: { type: DataTypes.STRING(50), allowNull: false },
    jumlah: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'lunas'),
      allowNull: false,
      defaultValue: 'pending',
    },
    tanggalBayar: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: 'pembayaran', underscored: true, timestamps: false }
);

module.exports = Pembayaran;