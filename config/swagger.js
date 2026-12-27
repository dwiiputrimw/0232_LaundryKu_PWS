// Spesifikasi OpenAPI untuk LaundryKu API
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const resp = (name) => ({ $ref: `#/components/responses/${name}` });

const json = (schema, example) => ({
  'application/json': example ? { schema, example } : { schema },
});

const body = (schema, example) => ({
  required: true,
  content: json(schema, example),
});

const ok = (description, schema) => ({
  description,
  content: json(schema || { type: 'object' }),
});

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', example: 1 },
  description: 'ID data',
};

// Contoh nilai hanya ditulis di deskripsi, tidak diisi otomatis ke kolom
const query = (name, description, example, type = 'string') => ({
  name,
  in: 'query',
  required: false,
  description: `${description}. Contoh: ${example}`,
  schema: { type },
});

const secured = [{ bearerAuth: [] }];

// Respons error yang dipakai berulang pada endpoint yang butuh login
const authErrors = {
  401: resp('Unauthorized'),
  403: resp('Forbidden'),
};

// Satu set endpoint CRUD standar
const crud = ({ tag, base, schema, input, example, searchParams = [], listDesc, who }) => ({
  [base]: {
    get: {
      tags: [tag],
      summary: `Daftar ${tag.toLowerCase()}`,
      description: listDesc || `Mengambil semua data ${tag.toLowerCase()}.`,
      security: secured,
      parameters: searchParams,
      responses: {
        200: ok('Berhasil', {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: { type: 'array', items: ref(schema) },
          },
        }),
        401: resp('Unauthorized'),
      },
    },
    post: {
      tags: [tag],
      summary: `Tambah ${tag.toLowerCase()} (${who})`,
      security: secured,
      requestBody: body(ref(input), example),
      responses: {
        201: ok('Data dibuat', { type: 'object' }),
        400: resp('BadRequest'),
        409: resp('Conflict'),
        ...authErrors,
      },
    },
  },
  [`${base}/{id}`]: {
    get: {
      tags: [tag],
      summary: `Detail ${tag.toLowerCase()}`,
      security: secured,
      parameters: [idParam],
      responses: {
        200: ok('Berhasil', { type: 'object' }),
        401: resp('Unauthorized'),
        404: resp('NotFound'),
      },
    },
    put: {
      tags: [tag],
      summary: `Ubah ${tag.toLowerCase()} (${who})`,
      security: secured,
      parameters: [idParam],
      requestBody: body(ref(input), example),
      responses: {
        200: ok('Data diubah', { type: 'object' }),
        400: resp('BadRequest'),
        404: resp('NotFound'),
        409: resp('Conflict'),
        ...authErrors,
      },
    },
    delete: {
      tags: [tag],
      summary: `Hapus ${tag.toLowerCase()} (${who})`,
      description: 'Jika data masih dipakai data lain, server mengembalikan 409.',
      security: secured,
      parameters: [idParam],
      responses: {
        200: ok('Data dihapus', {
          type: 'object',
          properties: { message: { type: 'string', example: 'Data dihapus' } },
        }),
        404: resp('NotFound'),
        409: resp('Conflict'),
        ...authErrors,
      },
    },
  },
});

const paths = {
  '/api/health': {
    get: {
      tags: ['Health'],
      summary: 'Cek status API',
      responses: {
        200: ok('API berjalan', {
          type: 'object',
          properties: { status: { type: 'string', example: 'ok' } },
        }),
      },
    },
  },

  // ---------- AUTH ----------
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Daftar akun baru (selalu menjadi customer)',
      requestBody: body(ref('RegisterInput'), {
        nama: 'Budi',
        email: 'budi@mail.com',
        password: 'rahasia123',
      }),
      responses: {
        201: ok('Akun dibuat', { type: 'object' }),
        400: resp('BadRequest'),
        409: resp('Conflict'),
      },
    },
  },
  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login dan dapatkan access token serta refresh token',
      requestBody: body(ref('LoginInput'), {
        email: 'budi@mail.com',
        password: 'rahasia123',
      }),
      responses: {
        200: ok('Login berhasil. Berisi accessToken dan refreshToken.', ref('TokenResponse')),
        400: resp('BadRequest'),
        401: resp('Unauthorized'),
      },
    },
  },
  '/api/auth/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Tukar refresh token dengan token baru (rotasi)',
      description:
        'Refresh token hanya berlaku satu kali. Setelah dipakai, refresh token lama ditolak.',
      requestBody: body(ref('RefreshInput'), { refreshToken: '<REFRESH_TOKEN>' }),
      responses: {
        200: ok('Token baru dibuat', ref('TokenResponse')),
        400: resp('BadRequest'),
        401: resp('Unauthorized'),
      },
    },
  },

  // ---------- KATEGORI ----------
  ...crud({
    tag: 'Kategori',
    base: '/api/kategori',
    schema: 'Kategori',
    input: 'KategoriInput',
    example: { namaKategori: 'Reguler' },
    who: 'admin',
    searchParams: [query('search', 'Cari berdasarkan nama kategori', 'reg')],
  }),

  // ---------- LAYANAN ----------
  ...crud({
    tag: 'Layanan',
    base: '/api/layanan',
    schema: 'Layanan',
    input: 'LayananInput',
    example: { namaLayanan: 'Cuci Lipat', hargaPerKg: 6000, kategoriId: 1 },
    who: 'admin',
    listDesc: 'Mendukung pencarian dan filter lewat query string.',
    searchParams: [
      query('search', 'Cari berdasarkan nama layanan', 'cuci'),
      query('kategoriId', 'Filter berdasarkan kategori', 1, 'integer'),
    ],
  }),

  // ---------- PESANAN ----------
  '/api/pesanan': {
    get: {
      tags: ['Pesanan'],
      summary: 'Daftar pesanan',
      description: 'Customer hanya melihat pesanan miliknya. Admin melihat semua pesanan.',
      security: secured,
      parameters: [
        query('status', 'Filter status pesanan (diterima, dicuci, selesai, diambil)', 'dicuci'),
        query('search', 'Cari berdasarkan kode pesanan', 'LK-20261227'),
      ],
      responses: {
        200: ok('Berhasil', {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: { type: 'array', items: ref('Pesanan') },
          },
        }),
        400: resp('BadRequest'),
        401: resp('Unauthorized'),
      },
    },
    post: {
      tags: ['Pesanan'],
      summary: 'Buat pesanan (customer)',
      description:
        'Kode pesanan, subtotal, dan total harga dihitung oleh server. Status awal adalah diterima.',
      security: secured,
      requestBody: body(ref('PesananInput'), {
        items: [
          { layananId: 1, beratKg: 2 },
          { layananId: 5, beratKg: 1 },
        ],
      }),
      responses: {
        201: ok('Pesanan dibuat', { type: 'object' }),
        400: resp('BadRequest'),
        404: resp('NotFound'),
        ...authErrors,
      },
    },
  },
  '/api/pesanan/{id}': {
    get: {
      tags: ['Pesanan'],
      summary: 'Detail pesanan beserta rinciannya',
      description: 'Customer hanya bisa melihat pesanan miliknya.',
      security: secured,
      parameters: [idParam],
      responses: {
        200: ok('Berhasil', { type: 'object' }),
        401: resp('Unauthorized'),
        404: resp('NotFound'),
      },
    },
    put: {
      tags: ['Pesanan'],
      summary: 'Ubah status pesanan (admin)',
      description:
        'Status hanya boleh maju satu langkah: diterima, dicuci, selesai, diambil.',
      security: secured,
      parameters: [idParam],
      requestBody: body(ref('StatusInput'), { status: 'dicuci' }),
      responses: {
        200: ok('Status diubah', { type: 'object' }),
        400: resp('BadRequest'),
        404: resp('NotFound'),
        ...authErrors,
      },
    },
    delete: {
      tags: ['Pesanan'],
      summary: 'Hapus pesanan (admin)',
      security: secured,
      parameters: [idParam],
      responses: {
        200: ok('Pesanan dihapus', { type: 'object' }),
        404: resp('NotFound'),
        409: resp('Conflict'),
        ...authErrors,
      },
    },
  },

  // ---------- PEMBAYARAN ----------
  ...crud({
    tag: 'Pembayaran',
    base: '/api/pembayaran',
    schema: 'Pembayaran',
    input: 'PembayaranInput',
    example: { pesananId: 1, metode: 'transfer', jumlah: 20000, status: 'lunas' },
    who: 'admin',
    listDesc:
      'Satu pesanan hanya boleh punya satu pembayaran. Status lunas mensyaratkan jumlah minimal sama dengan total pesanan.',
    searchParams: [query('search', 'Kata kunci pencarian', 'transfer')],
  }),

  // ---------- USERS ----------
  ...crud({
    tag: 'Users',
    base: '/api/users',
    schema: 'User',
    input: 'UserInput',
    example: { nama: 'Siti', email: 'siti@mail.com', password: 'rahasia123', role: 'customer' },
    who: 'admin',
    searchParams: [query('search', 'Cari berdasarkan nama atau email', 'admin')],
  }),
};

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'LaundryKu API',
    version: '1.0.0',
    description:
      'REST API manajemen laundry kiloan. Login lewat /api/auth/login, salin accessToken, ' +
      'klik tombol Authorize, lalu tempel token (tanpa kata Bearer).',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Kategori' },
    { name: 'Layanan' },
    { name: 'Pesanan' },
    { name: 'Pembayaran' },
    { name: 'Users' },
  ],
  paths,
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      RegisterInput: {
        type: 'object',
        required: ['nama', 'email', 'password'],
        properties: {
          nama: { type: 'string', example: 'Budi' },
          email: { type: 'string', format: 'email', example: 'budi@mail.com' },
          password: { type: 'string', example: 'rahasia123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'budi@mail.com' },
          password: { type: 'string', example: 'rahasia123' },
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refreshToken'],
        properties: { refreshToken: { type: 'string' } },
      },
      TokenResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Login berhasil' },
          data: {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  id: { type: 'integer', example: 2 },
                  nama: { type: 'string', example: 'Budi' },
                  email: { type: 'string', example: 'budi@mail.com' },
                  role: { type: 'string', example: 'customer' },
                },
              },
              accessToken: { type: 'string' },
              refreshToken: { type: 'string' },
            },
          },
        },
      },
      KategoriInput: {
        type: 'object',
        required: ['namaKategori'],
        properties: { namaKategori: { type: 'string', example: 'Reguler' } },
      },
      Kategori: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          namaKategori: { type: 'string', example: 'Reguler' },
        },
      },
      LayananInput: {
        type: 'object',
        required: ['namaLayanan', 'hargaPerKg', 'kategoriId'],
        properties: {
          namaLayanan: { type: 'string', example: 'Cuci Lipat' },
          hargaPerKg: { type: 'number', example: 6000 },
          kategoriId: { type: 'integer', example: 1 },
        },
      },
      Layanan: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          namaLayanan: { type: 'string', example: 'Cuci Lipat' },
          hargaPerKg: { type: 'string', example: '6000.00' },
          kategoriId: { type: 'integer', example: 1 },
          Kategori: ref('Kategori'),
        },
      },
      PesananInput: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['layananId', 'beratKg'],
              properties: {
                layananId: { type: 'integer', example: 1 },
                beratKg: { type: 'number', example: 2 },
                dipesan: { type: 'integer', example: 1, description: 'Opsional, default 1' },
              },
            },
          },
        },
      },
      ItemPesanan: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          layananId: { type: 'integer', example: 1 },
          namaLayanan: { type: 'string', example: 'Cuci Lipat' },
          hargaPerKg: { type: 'string', example: '6000.00' },
          beratKg: { type: 'string', example: '2.50' },
          subtotal: { type: 'string', example: '15000.00' },
        },
      },
      Pesanan: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          kodePesanan: { type: 'string', example: 'LK-20261225-DEE0CD' },
          status: { type: 'string', enum: ['diterima', 'dicuci', 'selesai', 'diambil'] },
          tanggalMasuk: { type: 'string', format: 'date-time' },
          totalHarga: { type: 'string', example: '27000.00' },
          userId: { type: 'integer', example: 2 },
          items: { type: 'array', items: ref('ItemPesanan') },
          pelanggan: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 2 },
              nama: { type: 'string', example: 'Budi' },
              email: { type: 'string', example: 'budi@mail.com' },
            },
          },
        },
      },
      StatusInput: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['diterima', 'dicuci', 'selesai', 'diambil'] },
        },
      },
      PembayaranInput: {
        type: 'object',
        required: ['pesananId', 'metode', 'jumlah'],
        properties: {
          pesananId: { type: 'integer', example: 1 },
          metode: { type: 'string', enum: ['tunai', 'transfer', 'qris'] },
          jumlah: { type: 'number', example: 20000 },
          status: { type: 'string', enum: ['pending', 'lunas'], example: 'lunas' },
        },
      },
      Pembayaran: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          pesananId: { type: 'integer', example: 1 },
          metode: { type: 'string', example: 'transfer' },
          jumlah: { type: 'string', example: '20000.00' },
          status: { type: 'string', example: 'lunas' },
        },
      },
      UserInput: {
        type: 'object',
        required: ['nama', 'email', 'password'],
        properties: {
          nama: { type: 'string', example: 'Siti' },
          email: { type: 'string', format: 'email', example: 'siti@mail.com' },
          password: { type: 'string', example: 'rahasia123' },
          role: { type: 'string', enum: ['admin', 'customer'], example: 'customer' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nama: { type: 'string', example: 'Siti' },
          email: { type: 'string', example: 'siti@mail.com' },
          role: { type: 'string', example: 'customer' },
        },
      },
      Error: {
        type: 'object',
        properties: { message: { type: 'string', example: 'Pesan error' } },
      },
    },
    responses: {
      BadRequest: {
        description: 'Input tidak valid (400)',
        content: json(ref('Error')),
      },
      Unauthorized: {
        description: 'Token tidak ada, salah, atau kedaluwarsa (401)',
        content: json(ref('Error')),
      },
      Forbidden: {
        description: 'Role tidak diizinkan (403)',
        content: json(ref('Error')),
      },
      NotFound: {
        description: 'Data tidak ditemukan (404)',
        content: json(ref('Error')),
      },
      Conflict: {
        description: 'Data sudah ada atau masih dipakai data lain (409)',
        content: json(ref('Error')),
      },
    },
  },
};

module.exports = spec;