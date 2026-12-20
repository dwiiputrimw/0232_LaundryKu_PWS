const { sequelize } = require('../models');

async function migrate() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('✅ Migrasi selesai. 6 tabel siap: users, kategori, layanan, pesanan, detail_pesanan, pembayaran');
  } catch (err) {
    console.error('❌ Migrasi gagal:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrate();