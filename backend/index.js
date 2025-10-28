const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

// Setup multer untuk upload file, semua jenis file diizinkan
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Semua file diterima
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname); // Simpen nama asli
  },
});
const upload = multer({ storage });

// Pastikan folder uploads ada
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Fungsi hash kunci ke panjang yang dibutuhkan
function hashKey(key, length) {
  return crypto.createHash('sha256').update(key).digest().slice(0, length); // Hash dan potong ke panjang yang dibutuhkan
}

// Fungsi enkripsi AES-256-CBC
function encryptAES256CBC(data, key) {
  const iv = crypto.randomBytes(16); // IV 16 bytes
  const cipherKey = hashKey(key, 32); // Hash ke 32 byte buat AES-256
  const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
  let encrypted = cipher.update(data);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return Buffer.concat([iv, encrypted]); // Gabungin IV sama encrypted data
}

// Fungsi dekripsi AES-256-CBC
function decryptAES256CBC(data, key) {
  const iv = data.slice(0, 16); // Ambil IV
  const encryptedData = data.slice(16);
  const cipherKey = hashKey(key, 32); // Hash kunci yang sama
  const decipher = crypto.createDecipheriv('aes-256-cbc', cipherKey, iv);
  let decrypted = decipher.update(encryptedData);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted;
}

// Fungsi enkripsi Triple DES
function encryptTripleDES(data, key) {
  const iv = crypto.randomBytes(8); // IV 8 bytes untuk 3DES
  const cipherKey = hashKey(key, 24); // Hash ke 24 byte buat 3DES
  const cipher = crypto.createCipheriv('des-ede3-cbc', cipherKey, iv);
  let encrypted = cipher.update(data);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return Buffer.concat([iv, encrypted]); // Gabungin IV sama encrypted data
}

// Fungsi dekripsi Triple DES
function decryptTripleDES(data, key) {
  const iv = data.slice(0, 8); // Ambil IV
  const encryptedData = data.slice(8);
  const cipherKey = hashKey(key, 24); // Hash kunci yang sama
  const decipher = crypto.createDecipheriv('des-ede3-cbc', cipherKey, iv);
  let decrypted = decipher.update(encryptedData);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted;
}

// Endpoint upload dan enkripsi
app.post('/encrypt-file', upload.single('file'), (req, res) => {
  console.log('Received request:', req.body); // Debug: cek apa yang diterima
  const { key, algorithm } = req.body;
  if (!req.file || !key || !algorithm) {
    return res.status(400).json({ error: 'Missing file, key, or algorithm' });
  }

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    console.log('File size:', fileBuffer.length, 'bytes'); // Debug: cek file
    let encryptedBuffer;
    if (algorithm.toLowerCase() === 'aes-cbc') {
      console.log('Using AES-256-CBC');
      encryptedBuffer = encryptAES256CBC(fileBuffer, key);
    } else if (algorithm.toLowerCase() === 'triple-des') {
      console.log('Using Triple DES');
      encryptedBuffer = encryptTripleDES(fileBuffer, key);
    } else {
      console.log('Invalid algorithm:', algorithm); // Debug: nilai yang salah
      return res.status(400).json({ error: `Invalid algorithm: ${algorithm}` });
    }
    const originalName = req.file.originalname;
    const outputPath = `uploads/encrypted-${Date.now()}-${originalName}.enc`; // Selalu .enc
    fs.writeFileSync(outputPath, encryptedBuffer);
    res.json({ filePath: outputPath.replace('uploads/', '') });
  } catch (err) {
    console.error('Encryption error:', err); // Debug error
    res.status(500).json({ error: err.message });
  }
});

// Endpoint dekripsi
app.post('/decrypt-file', upload.single('file'), (req, res) => {
  console.log('Received request:', req.body); // Debug: cek apa yang diterima
  const { key, algorithm } = req.body;
  if (!req.file || !key || !algorithm) {
    return res.status(400).json({ error: 'Missing file, key, or algorithm' });
  }

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    console.log('File size:', fileBuffer.length, 'bytes'); // Debug: cek file
    let decryptedBuffer;
    if (algorithm.toLowerCase() === 'aes-cbc') {
      console.log('Using AES-256-CBC');
      decryptedBuffer = decryptAES256CBC(fileBuffer, key);
    } else if (algorithm.toLowerCase() === 'triple-des') {
      console.log('Using Triple DES');
      decryptedBuffer = decryptTripleDES(fileBuffer, key);
    } else {
      console.log('Invalid algorithm:', algorithm); // Debug: nilai yang salah
      return res.status(500).json({ error: `Invalid algorithm: ${algorithm}` });
    }
    const originalName = req.file.originalname.replace(/\.enc$/, ''); // Hapus .enc kalau ada
    const originalExt = originalName.split('.').pop().toLowerCase(); // Ambil ekstensi asli
    const baseName = originalName.replace(/\.[^.]+$/, ''); // Ambil nama tanpa ekstensi
    const outputPath = `uploads/decrypted-${Date.now()}-${baseName}.${originalExt}`; // Kembali ke ekstensi asli
    fs.writeFileSync(outputPath, decryptedBuffer);
    res.json({ filePath: outputPath.replace('uploads/', '') });
  } catch (err) {
    console.error('Decryption error:', err); // Debug error
    res.status(500).json({ error: err.message });
  }
});

// Endpoint download file
app.get('/download/:filePath', (req, res) => {
  const filePath = `uploads/${req.params.filePath}`;
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

app.listen(3000, () => {
  console.log('Backend server running on http://localhost:3000');
});