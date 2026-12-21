const bcrypt = require('bcryptjs');
const { User } = require('../models');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/tokens');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await user.update({ refreshToken: hashToken(refreshToken) });
  return { accessToken, refreshToken };
}

exports.register = async (req, res) => {
  const { nama, email, password } = req.body || {};

  if (!nama || !email || !password) {
    return res.status(400).json({ message: 'nama, email, dan password wajib diisi' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ message: 'Password minimal 8 karakter' });
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    return res.status(409).json({ message: 'Email sudah terdaftar' });
  }

  const hash = await bcrypt.hash(String(password), 10);
  const user = await User.create({ nama, email, password: hash, role: 'customer' });

  res.status(201).json({
    message: 'Registrasi berhasil',
    data: { id: user.id, nama: user.nama, email: user.email, role: user.role },
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'email dan password wajib diisi' });
  }

  const user = await User.findOne({ where: { email } });
  const valid = user && (await bcrypt.compare(String(password), user.password));
  if (!valid) {
    return res.status(401).json({ message: 'Email atau password salah' });
  }

  const tokens = await issueTokens(user);
  res.json({
    message: 'Login berhasil',
    data: {
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
      ...tokens,
    },
  });
};

exports.refresh = async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ message: 'refreshToken wajib diisi' });
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    return res.status(401).json({ message: 'Refresh token tidak valid atau kedaluwarsa' });
  }

  const user = await User.findByPk(payload.id);
  if (!user || user.refreshToken !== hashToken(refreshToken)) {
    return res.status(401).json({ message: 'Refresh token tidak valid' });
  }

  const tokens = await issueTokens(user);
  res.json({ message: 'Token diperbarui', data: tokens });
};