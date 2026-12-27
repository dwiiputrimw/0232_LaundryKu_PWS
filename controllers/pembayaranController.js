const { Op } = require('sequelize');
const { Pembayaran, Pesanan } = require('../models');

const METODE = ['tunai', 'transfer', 'qris'];
const STATUS = ['pending', 'lunas'];
const MAX_JUMLAH = 999999999;

const include = [
  { model: Pesanan, attributes: ['id', 'kodePesanan', 'status', 'totalHarga'] },
];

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

function validNominal(n) {
  return Number.isFinite(n) && n > 0 && n <= MAX_JUMLAH;
}

exports.list = async (req, res) => {
  const { search, status } = req.query;
  const where = {};

  if (status !== undefined) {
    if (!STATUS.includes(status)) {
      return res.status(400).json({ message: `status harus salah satu dari: ${STATUS.join(', ')}` });
    }
    where.status = status;
  }

  if (search) {
    const pesananCocok = await Pesanan.findAll({
      where: { kodePesanan: { [Op.iLike]: `%${search}%` } },
      attributes: ['id'],
    });
    where[Op.or] = [
      { metode: { [Op.iLike]: `%${search}%` } },
      { pesananId: pesananCocok.map((p) => p.id) },
    ];
  }

  const data = await Pembayaran.findAll({ where, include, order: [['id', 'ASC']] });
  res.json({ message: 'Daftar pembayaran', data });
};

exports.detail = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const data = await Pembayaran.findByPk(id, { include });
  if (!data) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
  res.json({ message: 'Detail pembayaran', data });
};

exports.create = async (req, res) => {
  const { pesananId, metode, jumlah, status = 'pending' } = req.body || {};

  const pid = parseId(pesananId);
  if (!pid) {
    return res.status(400).json({ message: 'pesananId wajib diisi dengan angka yang valid' });
  }
  if (!METODE.includes(metode)) {
    return res.status(400).json({ message: `metode harus salah satu dari: ${METODE.join(', ')}` });
  }
  if (!STATUS.includes(status)) {
    return res.status(400).json({ message: `status harus salah satu dari: ${STATUS.join(', ')}` });
  }

  const pesanan = await Pesanan.findByPk(pid);
  if (!pesanan) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

  if (await Pembayaran.findOne({ where: { pesananId: pid } })) {
    return res.status(409).json({ message: 'Pesanan ini sudah memiliki pembayaran' });
  }

  const total = Number(pesanan.totalHarga);
  const nominal = jumlah === undefined ? total : round2(toNumber(jumlah));
  if (!validNominal(nominal)) {
    return res.status(400).json({ message: 'jumlah harus berupa angka lebih dari 0' });
  }
  if (status === 'lunas' && nominal < total) {
    return res.status(400).json({ message: 'Jumlah kurang dari total pesanan' });
  }

  const created = await Pembayaran.create({
    pesananId: pid,
    metode,
    jumlah: nominal,
    status,
    tanggalBayar: status === 'lunas' ? new Date() : null,
  });
  const data = await Pembayaran.findByPk(created.id, { include });
  res.status(201).json({ message: 'Pembayaran dibuat', data });
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const pembayaran = await Pembayaran.findByPk(id, { include });
  if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });

  const { metode, jumlah, status } = req.body || {};
  const changes = {};

  if (metode !== undefined) {
    if (!METODE.includes(metode)) {
      return res.status(400).json({ message: `metode harus salah satu dari: ${METODE.join(', ')}` });
    }
    changes.metode = metode;
  }
  if (jumlah !== undefined) {
    const nominal = round2(toNumber(jumlah));
    if (!validNominal(nominal)) {
      return res.status(400).json({ message: 'jumlah harus berupa angka lebih dari 0' });
    }
    changes.jumlah = nominal;
  }
  if (status !== undefined) {
    if (!STATUS.includes(status)) {
      return res.status(400).json({ message: `status harus salah satu dari: ${STATUS.join(', ')}` });
    }
    changes.status = status;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ message: 'Tidak ada data yang diubah' });
  }

  const finalStatus = changes.status || pembayaran.status;
  const finalJumlah = changes.jumlah !== undefined ? changes.jumlah : Number(pembayaran.jumlah);

  if (finalStatus === 'lunas' && finalJumlah < Number(pembayaran.Pesanan.totalHarga)) {
    return res.status(400).json({ message: 'Jumlah kurang dari total pesanan' });
  }
  if (finalStatus === 'lunas' && !pembayaran.tanggalBayar) changes.tanggalBayar = new Date();
  if (finalStatus === 'pending') changes.tanggalBayar = null;

  await pembayaran.update(changes);
  const data = await Pembayaran.findByPk(id, { include });
  res.json({ message: 'Pembayaran diperbarui', data });
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const pembayaran = await Pembayaran.findByPk(id);
  if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
  await pembayaran.destroy();
  res.json({ message: 'Pembayaran dihapus' });
};