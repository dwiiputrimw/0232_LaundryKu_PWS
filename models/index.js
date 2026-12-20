const sequelize = require('../config/database');
const User = require('./user');
const Kategori = require('./kategori');
const Layanan = require('./layanan');
const Pesanan = require('./pesanan');
const DetailPesanan = require('./detailPesanan');
const Pembayaran = require('./pembayaran');

const fk = (name, field, extra = {}) => ({ name, field, allowNull: false, ...extra });

// Kategori 1 - N Layanan
Kategori.hasMany(Layanan, { foreignKey: fk('kategoriId', 'kategori_id'), onDelete: 'RESTRICT' });
Layanan.belongsTo(Kategori, { foreignKey: fk('kategoriId', 'kategori_id') });

// Users 1 - N Pesanan
User.hasMany(Pesanan, { foreignKey: fk('userId', 'user_id'), onDelete: 'RESTRICT' });
Pesanan.belongsTo(User, { foreignKey: fk('userId', 'user_id') });

// Pesanan 1 - N DetailPesanan
Pesanan.hasMany(DetailPesanan, { foreignKey: fk('pesananId', 'pesanan_id'), onDelete: 'CASCADE' });
DetailPesanan.belongsTo(Pesanan, { foreignKey: fk('pesananId', 'pesanan_id') });

// Layanan 1 - N DetailPesanan
Layanan.hasMany(DetailPesanan, { foreignKey: fk('layananId', 'layanan_id'), onDelete: 'RESTRICT' });
DetailPesanan.belongsTo(Layanan, { foreignKey: fk('layananId', 'layanan_id') });

// Pesanan 1 - 0..1 Pembayaran
Pesanan.hasOne(Pembayaran, {
  foreignKey: fk('pesananId', 'pesanan_id', { unique: true }),
  onDelete: 'CASCADE',
});
Pembayaran.belongsTo(Pesanan, { foreignKey: fk('pesananId', 'pesanan_id', { unique: true }) });

module.exports = { sequelize, User, Kategori, Layanan, Pesanan, DetailPesanan, Pembayaran };