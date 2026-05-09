require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');
const Mod = require('./models/Mod');

const app = express();
const PORT = process.env.PORT || 3000;

// 🔗 Conexión a MongoDB Atlas
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://hitamuki16k_db_user:8HFUbFAZkrGWtpA2@ac-5ln6pr4-shard-00-00.pgqfcys.mongodb.net:27017,ac-5ln6pr4-shard-00-01.pgqfcys.mongodb.net:27017,ac-5ln6pr4-shard-00-02.pgqfcys.mongodb.net:27017/?ssl=true&replicaSet=atlas-11dnl8-shard-0&authSource=admin&appName=Cluster0";

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Sesión para autenticación de admin
app.use(session({
  secret: process.env.SESSION_SECRET || 'clave-secreta-segura-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    maxAge: 24 * 60 * 60 * 1000, // 24 horas
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Middleware para verificar admin
const requireAdmin = (req, res, next) => {
  if (req.session.isAdmin) {
    return next();
  }
  res.redirect('/');
};

// 🔗 Conectar a MongoDB
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ Conectado exitosamente a MongoDB Atlas');
    
    // Test de lectura/escritura
    await Mod.findOne().limit(1);
    console.log('✅ Prueba de lectura exitosa');
    
  } catch (error) {
    console.error('❌ Error de conexión a MongoDB:', error.message);
    console.log('💡 Verifica tu conexión a internet y las credenciales de MongoDB Atlas');
  }
}

// 🌐 RUTAS

// Ruta principal - Formulario de registro
app.get('/', async (req, res) => {
  try {
    res.render('index', { 
      mensaje: null, 
      tipoMensaje: null,
      isAdmin: req.session.isAdmin 
    });
  } catch (error) {
    console.error('Error al cargar formulario:', error);
    res.status(500).render('index', { 
      mensaje: 'Error al cargar el formulario', 
      tipoMensaje: 'danger',
      isAdmin: req.session.isAdmin 
    });
  }
});

// POST - Registrar nuevo mod
app.post('/registro', async (req, res) => {
  try {
    const { nombre, autor, categoria, url } = req.body;
    
    // Validaciones básicas
    if (!nombre || !autor || !categoria) {
      return res.render('index', {
        mensaje: 'Faltan campos obligatorios',
        tipoMensaje: 'warning',
        isAdmin: req.session.isAdmin
      });
    }
    
    const nuevoMod = new Mod({
      nombre: nombre.trim(),
      autor: autor.trim(),
      categoria,
      url: url ? url.trim() : ''
    });
    
    await nuevoMod.save();
    
    res.render('index', {
      mensaje: 'felicidades has registrado tu mod',
      tipoMensaje: 'success',
      isAdmin: req.session.isAdmin
    });
    
  } catch (error) {
    console.error('Error al registrar mod:', error);
    
    let mensajeError = 'Error al registrar el mod';
    if (error.name === 'ValidationError') {
      mensajeError = Object.values(error.errors).map(err => err.message).join(', ');
    }
    
    res.render('index', {
      mensaje: `❌ ${mensajeError}`,
      tipoMensaje: 'danger',
      isAdmin: req.session.isAdmin
    });
  }
});

// Ruta de login para admin (modal)
app.post('/admin/login', (req, res) => {
  const { usuario, password } = req.body;
  
  if (usuario === 'mango' && password === '1234') {
    req.session.isAdmin = true;
    res.json({ success: true, redirect: '/admin' });
  } else {
    res.json({ success: false, message: 'Usuario o contraseña incorrectos' });
  }
});

// Panel de administrador
app.get('/admin', requireAdmin, async (req, res) => {
  try {
    const mods = await Mod.find().sort({ fechaRegistro: -1 });
    res.render('admin', { mods, isAdmin: true, mensaje: null });
  } catch (error) {
    console.error('Error al cargar mods:', error);
    res.render('admin', { mods: [], isAdmin: true, mensaje: 'Error al cargar los datos' });
  }
});

// API: Obtener mods (para admin)
app.get('/api/mods', requireAdmin, async (req, res) => {
  try {
    const mods = await Mod.find().sort({ fechaRegistro: -1 });
    res.json({ success: true, data: mods });
  } catch (error) {
    console.error('Error API:', error);
    res.status(500).json({ success: false, message: 'Error al obtener mods' });
  }
});

// API: Actualizar mod
app.put('/api/mods/:id', requireAdmin, async (req, res) => {
  try {
    const { nombre, autor, categoria, url } = req.body;
    
    if (!nombre || !autor || !categoria) {
      return res.status(400).json({ success: false, message: 'Faltan campos obligatorios' });
    }
    
    const modActualizado = await Mod.findByIdAndUpdate(
      req.params.id,
      {
        nombre: nombre.trim(),
        autor: autor.trim(),
        categoria,
        url: url ? url.trim() : ''
      },
      { new: true, runValidators: true }
    );
    
    if (!modActualizado) {
      return res.status(404).json({ success: false, message: 'Mod no encontrado' });
    }
    
    res.json({ success: true, data: modActualizado, message: 'Mod actualizado' });
    
  } catch (error) {
    console.error('Error al actualizar:', error);
    
    let mensajeError = 'Error al actualizar el mod';
    if (error.name === 'ValidationError') {
      mensajeError = Object.values(error.errors).map(err => err.message).join(', ');
    }
    
    res.status(400).json({ success: false, message: mensajeError });
  }
});

// API: Eliminar mod
app.delete('/api/mods/:id', requireAdmin, async (req, res) => {
  try {
    const modEliminado = await Mod.findByIdAndDelete(req.params.id);
    
    if (!modEliminado) {
      return res.status(404).json({ success: false, message: 'Mod no encontrado' });
    }
    
    res.json({ success: true, message: 'Mod eliminado correctamente' });
    
  } catch (error) {
    console.error('Error al eliminar:', error);
    res.status(500).json({ success: false, message: 'Error al eliminar el mod' });
  }
});

// Logout
app.post('/admin/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('Error al cerrar sesión:', err);
    res.redirect('/');
  });
});

// 🚀 Iniciar servidor
async function startServer() {
  await connectDB();
  
  app.listen(PORT, () => {
    console.log(`🌐 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`🔧 Modo: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();

// Manejo de cierre graceful
process.on('SIGINT', async () => {
  console.log('\n🔄 Cerrando conexión a MongoDB...');
  await mongoose.connection.close();
  console.log('✅ Conexión cerrada. Servidor detenido.');
  process.exit(0);
});