const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pesanan = sequelize.define(
  'Pesanan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    kodePesanan: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    status: {
      type: DataTypes.ENUM('diterima', 'dicuci', 'selesai', 'diambil'),
      allowNull: false,
      defaultValue: 'diterima',
    },
    tanggalMasuk: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    totalHarga: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  },
  { tableName: 'pesanan', underscored: true, timestamps: false }
);

module.exports = Pesanan;