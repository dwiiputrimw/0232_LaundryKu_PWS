const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models');

const ROLES = ['admin', 'customer'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const safe = { exclude: ['password', 'refreshToken'] };

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

exports.list = async (req, res) => {
  const { search, role } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { nama: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (role !== undefined) {
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: 'role harus admin atau customer' });
    }
    where.role = role;
  }

  const data = await User.findAll({ where, attributes: safe, order: [['id', 'ASC']] });
  res.json({ message: 'Daftar user', data });
};

exports.detail = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  const data = await User.findByPk(id, { attributes: safe });
  if (!data) return res.status(404).json({ message: 'User tidak ditemukan' });
  res.json({ message: 'Detail user', data });
};

exports.create = async (req, res) => {
  const { nama, email, password, role = 'customer' } = req.body || {};

  if (!nama || !String(nama).trim() || !email || !password) {
    return res.status(400).json({ message: 'nama, email, dan password wajib diisi' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ message: 'Password minimal 8 karakter' });
  }
  if (!ROLES.includes(role)) {
    return res.status(400).json({ message: 'role harus admin atau customer' });
  }
  if (await User.findOne({ where: { email } })) {
    return res.status(409).json({ message: 'Email sudah terdaftar' });
  }

  const hash = await bcrypt.hash(String(password), 10);
  const created = await User.create({
    nama: String(nama).trim(),
    email,
    password: hash,
    role,
  });
  const data = await User.findByPk(created.id, { attributes: safe });
  res.status(201).json({ message: 'User dibuat', data });
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });

  const user = await User.findByPk(id);
  if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

  const { nama, email, password, role } = req.body || {};
  const changes = {};

  if (nama !== undefined) {
    const n = String(nama).trim();
    if (!n) return res.status(400).json({ message: 'nama tidak boleh kosong' });
    changes.nama = n;
  }

  if (email !== undefined) {
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Format email tidak valid' });
    }
    if (email !== user.email && (await User.findOne({ where: { email } }))) {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }
    changes.email = email;
  }

  if (password !== undefined) {
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter' });
    }
    changes.password = await bcrypt.hash(String(password), 10);
    changes.refreshToken = null;
  }

  if (role !== undefined) {
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: 'role harus admin atau customer' });
    }
    if (role !== user.role) {
      if (id === req.user.id) {
        return res.status(400).json({ message: 'Tidak bisa mengubah role akun sendiri' });
      }
      changes.refreshToken = null;
    }
    changes.role = role;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ message: 'Tidak ada data yang diubah' });
  }

  await user.update(changes);
  const data = await User.findByPk(id, { attributes: safe });
  res.json({ message: 'User diperbarui', data });
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tidak valid' });
  if (id === req.user.id) {
    return res.status(400).json({ message: 'Tidak bisa menghapus akun sendiri' });
  }

  const user = await User.findByPk(id);
  if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

  await user.destroy();
  res.json({ message: 'User dihapus' });
};