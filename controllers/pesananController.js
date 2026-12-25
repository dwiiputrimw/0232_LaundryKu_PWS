const crypto = require('crypto');
const { Op } = require('sequelize');
const { sequelize, Pesanan, DetailPesanan, Layanan, User } = require('../models');

const STATUS = ['diterima', 'dicuci', 'selesai', 'diambil'];
const MAX_ITEMS = 20;
const MAX_BERAT = 100;

function parseId(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function generateKode() {
  const d = new Date();
  const tgl = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  return `LK-${tgl}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function includeFor(role) {
  const list = [
    {
      model: DetailPesanan,
      include: [{ model: Layanan, attributes: ['id', 'namaLayanan', 'hargaPerKg'] }],
    },
  ];
  if (role === 'admin') list.push({ model: User, attributes: ['id', 'nama', 'email'] });
  return list;
}

function format(instance) {
  const row = instance.toJSON();
  const details = row.DetailPesanans || row.DetailPesanan || [];
  delete row.DetailPesanans;
  delete row.DetailPesanan;
  const user = row.User;
  delete row.User;

  row.items = details.map((d) => ({
    id: d.id,
    layananId: d.layananId,
    namaLayanan: d.Layanan ? d.Layanan.namaLayanan : null,
    hargaPerKg: d.Layanan ? d.Layanan.hargaPerKg : null,
    beratKg: d.beratKg,
    subtotal: d.subtotal,
  }));
  if (user) row.pelanggan = user;
  return row;
}

async function loadPesanan(id, role) {
  return Pesanan.findByPk(id, {
    include: includeFor(role),
    order: [[DetailPesanan, 'id', 'ASC']],
  });
}

exports.create = async (req, res) => {
  const { items } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'items wajib berupa daftar yang tidak kosong' });
  }
  if (items.length > MAX_ITEMS) {
    return res.status(400).json({ message: `items maksimal ${MAX_ITEMS}` });
  }

  const cleaned = [];
  const seen = new Set();
  for (const item of items) {
    const layananId = parseId(item && item.layananId);
    if (!layananId) return res.status(400).json({ message: 'layananId tidak valid' });

    const berat = round2(toNumber(item && item.beratKg));
    if (!(berat >= 0.01 && berat <= MAX_BERAT)) {
      return res
        .status(400)
        .json({ message: `beratKg harus antara 0.01 dan ${MAX_BERAT}` });
    }
    if (seen.has(layananId)) {
      return res.status(400).json({ message: 'layananId tidak boleh dobel' });
    }
    seen.add(layananId);
    cleaned.push({ layananId, beratKg: berat });
  }

  const layananList = await Layanan.findAll({
    where: { id: cleaned.map((c) => c.layananId) },
  });
  const byId = new Map(layananList.map((l) => [l.id, l]));
  for (const c of cleaned) {
    if (!byId.has(c.layananId)) {
      return res
        .status(404)
        .json({ message: `Layanan dengan id ${c.layananId} tidak ditemukan` });
    }
  }

  let total = 0;
  const rows = cleaned.map((c) => {
    const harga = Number(byId.get(c.layananId).hargaPerKg);
    const subtotal = round2(harga * c.beratKg);
    total += subtotal;
    return { layananId: c.layananId, beratKg: c.beratKg, subtotal };
  });
  total = round2(total);

  const pesanan = await sequelize.transaction(async (t) => {
    const created = await Pesanan.create(
      { userId: req.user.id, kodePesanan: generateKode(), totalHarga: total },
      { transaction: t }
    );
    await DetailPesanan.bulkCreate(
      rows.map((r) => ({ ...r, pesananId: created.id })),
      { transaction: t }
    );
    return created;
  });

  const data = await loadPesanan(pesanan.id, req.user.role);
  res.status(201).json({ message: 'Pesanan dibuat', data: format(data) });
};

exports.list = async (req, res) => {
  const { search, status } = req.query;
  const where = {};

  if (req.user.role !== 'admin') where.userId = req.user.id;

  if (status !== undefined) {
    if (!STATUS.includes(status)) {
      return res.status(400).json({ message: `status harus salah satu dari: ${STATUS.join(', ')}` });
    }
    where.status = status;
  }
  if (search) where.kodePesanan = { [Op.iLike]: `%${search}%` };

  const rows = await Pesanan.findAll({
    where,
    include: includeFor(req.user.role),
    order: [['id', 'DESC'], [DetailPesanan, 'id', 'ASC']],
  });
  res.json({ message: 'Daftar pesanan', data: rows.map(format) });
};

exports.detail = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const data = await loadPesanan(id, req.user.role);
  if (!data) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
  if (req.user.role !== 'admin' && data.userId !== req.user.id) {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  res.json({ message: 'Detail pesanan', data: format(data) });
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const { status } = req.body || {};
  if (!STATUS.includes(status)) {
    return res.status(400).json({ message: `status harus salah satu dari: ${STATUS.join(', ')}` });
  }

  const pesanan = await Pesanan.findByPk(id);
  if (!pesanan) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

  const now = STATUS.indexOf(pesanan.status);
  if (now === STATUS.length - 1) {
    return res
      .status(400)
      .json({ message: 'Pesanan sudah berstatus diambil dan tidak bisa diubah lagi' });
  }
  if (STATUS.indexOf(status) !== now + 1) {
    return res.status(400).json({ message: `Status berikutnya harus ${STATUS[now + 1]}` });
  }

  await pesanan.update({ status });
  const data = await loadPesanan(id, req.user.role);
  res.json({ message: 'Status pesanan diperbarui', data: format(data) });
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const pesanan = await Pesanan.findByPk(id);
  if (!pesanan) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

  await pesanan.destroy();
  res.json({ message: 'Pesanan dihapus' });
};