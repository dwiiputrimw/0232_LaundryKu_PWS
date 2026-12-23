const { Op } = require('sequelize');
const { Kategori } = require('../models');

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function cleanNama(body) {
  const nama = body && body.namaKategori;
  return nama && String(nama).trim() ? String(nama).trim() : null;
}

exports.list = async (req, res) => {
  const { search } = req.query;
  const where = search ? { namaKategori: { [Op.iLike]: `%${search}%` } } : {};
  const data = await Kategori.findAll({ where, order: [['id', 'ASC']] });
  res.json({ message: 'Daftar kategori', data });
};

exports.detail = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const data = await Kategori.findByPk(id);
  if (!data) return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  res.json({ message: 'Detail kategori', data });
};

exports.create = async (req, res) => {
  const nama = cleanNama(req.body);
  if (!nama) return res.status(400).json({ message: 'namaKategori wajib diisi' });
  const data = await Kategori.create({ namaKategori: nama });
  res.status(201).json({ message: 'Kategori dibuat', data });
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const nama = cleanNama(req.body);
  if (!nama) return res.status(400).json({ message: 'namaKategori wajib diisi' });
  const data = await Kategori.findByPk(id);
  if (!data) return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  await data.update({ namaKategori: nama });
  res.json({ message: 'Kategori diperbarui', data });
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const data = await Kategori.findByPk(id);
  if (!data) return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  await data.destroy();
  res.json({ message: 'Kategori dihapus' });
};