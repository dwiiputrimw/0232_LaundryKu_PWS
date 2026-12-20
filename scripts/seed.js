const bcrypt = require('bcryptjs');
const { sequelize, User, Kategori, Layanan } = require('../models');

const dataKategori = ['Reguler', 'Express'];

const dataLayanan = [
  { kategori: 'Reguler', namaLayanan: 'Cuci Lipat', hargaPerKg: 6000 },
  { kategori: 'Reguler', namaLayanan: 'Cuci Setrika', hargaPerKg: 8000 },
  { kategori: 'Reguler', namaLayanan: 'Setrika Saja', hargaPerKg: 5000 },
  { kategori: 'Express', namaLayanan: 'Cuci Lipat', hargaPerKg: 10000 },
  { kategori: 'Express', namaLayanan: 'Cuci Setrika', hargaPerKg: 12000 },
];

async function seed() {
  try {
    await sequelize.authenticate();

    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('ADMIN_EMAIL dan ADMIN_PASSWORD harus diisi di .env');
    }

    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await User.findOrCreate({
      where: { email: ADMIN_EMAIL },
      defaults: { nama: 'Admin LaundryKu', password: hash, role: 'admin' },
    });

    const kategoriMap = {};
    for (const nama of dataKategori) {
      const [kategori] = await Kategori.findOrCreate({ where: { namaKategori: nama } });
      kategoriMap[nama] = kategori;
    }

    for (const item of dataLayanan) {
      await Layanan.findOrCreate({
        where: { namaLayanan: item.namaLayanan, kategoriId: kategoriMap[item.kategori].id },
        defaults: { hargaPerKg: item.hargaPerKg },
      });
    }

    console.log('✅ Seed selesai: admin, kategori, dan layanan awal sudah terisi.');
  } catch (err) {
    console.error('❌ Seed gagal:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();