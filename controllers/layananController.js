const { Op } = require('sequelize');
const { Layanan, Kategori } = require('../models');

const include = [{ model: Kategori, attributes: ['id', 'namaKategori'] }];

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function validate(body) {
  const { namaLayanan, hargaPerKg, kategoriId } = body || {};

  const nama = namaLayanan && String(namaLayanan).trim();
  if (!nama) return { status: 400, message: 'namaLayanan wajib diisi' };

  const harga = Number(hargaPerKg);
  const hargaValid =
    ['number', 'string'].includes(typeof hargaPerKg) &&
    hargaPerKg !== '' &&
    Number.isFinite(harga) &&
    harga > 0 &&
    harga <= 99999999;
  if (!hargaValid) {
    return { status: 400, message: 'hargaPerKg harus berupa angka lebih dari 0' };
  }

  const kid = parseId(kategoriId);
  if (!kid) return { status: 400, message: 'kategoriId wajib diisi dengan angka yang valid' };

  const kategori = await Kategori.findByPk(kid);
  if (!kategori) return { status: 404, message: 'Kategori tidak ditemukan' };

  return { values: { namaLayanan: nama, hargaPerKg: harga, kategoriId: kid } };
}

async function isDuplicate(values, excludeId) {
  const where = { namaLayanan: values.namaLayanan, kategoriId: values.kategoriId };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  return Boolean(await Layanan.findOne({ where }));
}

exports.list = async (req, res) => {
  const { search, kategoriId } = req.query;
  const where = {};

  if (search) where.namaLayanan = { [Op.iLike]: `%${search}%` };
  if (kategoriId !== undefined) {
    const kid = parseId(kategoriId);
    if (!kid) return res.status(400).json({ message: 'kategoriId tidak valid' });
    where.kategoriId = kid;
  }

  const data = await Layanan.findAll({ where, include, order: [['id', 'ASC']] });
  res.json({ message: 'Daftar layanan', data });
};

exports.detail = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const data = await Layanan.findByPk(id, { include });
  if (!data) return res.status(404).json({ message: 'Layanan tidak ditemukan' });
  res.json({ message: 'Detail layanan', data });
};

exports.create = async (req, res) => {
  const result = await validate(req.body);
  if (result.message) return res.status(result.status).json({ message: result.message });

  if (await isDuplicate(result.values)) {
    return res.status(409).json({ message: 'Layanan sudah ada di kategori ini' });
  }

  const created = await Layanan.create(result.values);
  const data = await Layanan.findByPk(created.id, { include });
  res.status(201).json({ message: 'Layanan dibuat', data });
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const layanan = await Layanan.findByPk(id);
  if (!layanan) return res.status(404).json({ message: 'Layanan tidak ditemukan' });

  const result = await validate(req.body);
  if (result.message) return res.status(result.status).json({ message: result.message });

  if (await isDuplicate(result.values, id)) {
    return res.status(409).json({ message: 'Layanan sudah ada di kategori ini' });
  }

  await layanan.update(result.values);
  const data = await Layanan.findByPk(id, { include });
  res.json({ message: 'Layanan diperbarui', data });
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const layanan = await Layanan.findByPk(id);
  if (!layanan) return res.status(404).json({ message: 'Layanan tidak ditemukan' });
  await layanan.destroy();
  res.json({ message: 'Layanan dihapus' });
};