const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect('mongodb+srv://cahangiraliyev31_db_user:jeFcf0WlUiaH5wTP@mycluster.tkesa3k.mongodb.net/credentials?appName=MyCluster');

mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB-yə bağlandı!');
});

mongoose.connection.on('error', (err) => {
  console.log('❌ MongoDB xətası:', err);
});

// Credentials Schema
const credentialSchema = new mongoose.Schema({
  email: String,
  password: String,
  timestamp: Date,
  userAgent: String
});

const Credential = mongoose.model('Credential', credentialSchema);

// File Upload Schema
const fileSchema = new mongoose.Schema({
  filename: String,
  originalName: String,
  fileSize: Number,
  fileType: String,
  uploadDate: { type: Date, default: Date.now }
});

const File = mongoose.model('File', fileSchema);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /xlsx|xls|docx|doc|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || 
                     file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.mimetype === 'application/vnd.ms-excel' ||
                     file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                     file.mimetype === 'application/msword' ||
                     file.mimetype === 'application/pdf';

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Yalnız Excel, Word və PDF faylları qəbul edilir!'));
    }
  }
});

// API endpoint - Save credentials
app.post('/api/credentials', async (req, res) => {
  try {
    console.log('📥 Gələn məlumat:', req.body);
    const credential = new Credential(req.body);
    await credential.save();
    console.log('✅ Databazaya yazıldı!');
    res.status(200).json({ success: true });
  } catch (error) {
    console.log('❌ Xəta:', error);
    res.status(500).json({ error: error.message });
  }
});

// API endpoint - Upload file
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Fayl yüklənmədi' });
    }

    console.log('📤 Fayl yükləndi:', req.file.originalname);

    const fileRecord = new File({
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      fileType: req.file.mimetype
    });

    await fileRecord.save();
    console.log('✅ Fayl məlumatı databazaya yazıldı!');

    res.status(200).json({ 
      success: true,
      message: 'Fayl uğurla yükləndi',
      file: {
        name: req.file.originalname,
        size: req.file.size
      }
    });
  } catch (error) {
    console.log('❌ Fayl yükləmə xətası:', error);
    res.status(500).json({ error: error.message });
  }
});

// API endpoint - Get all uploaded files (for admin)
app.get('/api/files', async (req, res) => {
  try {
    const files = await File.find().sort({ uploadDate: -1 });
    res.status(200).json(files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API endpoint - Download file
app.get('/api/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filepath = path.join(__dirname, 'uploads', filename);
  
  if (fs.existsSync(filepath)) {
    res.download(filepath);
  } else {
    res.status(404).json({ error: 'Fayl tapılmadı' });
  }
});

// Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('🚀 Server işləyir: http://localhost:' + PORT);
  console.log('📡 API: http://localhost:' + PORT + '/api/credentials');
  console.log('📤 Upload: http://localhost:' + PORT + '/api/upload');
});
