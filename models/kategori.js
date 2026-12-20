const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Kategori = sequelize.define(
  'Kategori',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    namaKategori: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  },
  { tableName: 'kategori', underscored: true, timestamps: false }
);

module.exports = Kategori;