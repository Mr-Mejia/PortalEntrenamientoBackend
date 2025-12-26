const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Cargar variables de entorno
dotenv.config();

// Inicializar base de datos
const { initializeDatabase } = require('./database/init');
const { getDatabase } = require('./database/connection');

// Importar rutas
const authRoutes = require('./routes/auth');
const coursesRoutes = require('./routes/courses');
const progressRoutes = require('./routes/progress');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Crear carpeta de datos si no existe
const dataDir = path.dirname(process.env.DATABASE_PATH || './data/training.db');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Inicializar BD al arrancar
initializeDatabase();

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Rutas de autenticación
app.use('/api/auth', authRoutes);

// Rutas de cursos
app.use('/api/courses', coursesRoutes);

// Rutas de progreso
app.use('/api/progress', progressRoutes);

// Rutas de administración
app.use('/api/admin', adminRoutes);

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`📊 Base de datos: ${process.env.DATABASE_PATH}`);
});

module.exports = app;
