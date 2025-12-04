const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB bağlantısı
mongoose.connect('mongodb+srv://cahangiraliyev31_db_user:jeFcf0WlUiaH5wTP@mycluster.tkesa3k.mongodb.net/credentials?appName=MyCluster');

mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB-yə bağlandı!');
});

mongoose.connection.on('error', (err) => {
  console.log('❌ MongoDB xətası:', err);
});

// Schema
const credentialSchema = new mongoose.Schema({
  email: String,
  password: String,
  timestamp: Date,
  userAgent: String
});

const Credential = mongoose.model('Credential', credentialSchema);

// API endpoint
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

// Server
app.listen(3000, () => {
  console.log('🚀 Server işləyir: http://localhost:3000');
  console.log('📡 API: http://localhost:3000/api/credentials');
});