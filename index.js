require('dotenv').config({ path: '../gateway/.env' });
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');
const { connectToMongo, getDb } = require('./config/db');
const validarUsuarios = require('./middlewares/validarUsuarios');

const app = express();
app.use(cors());
app.use(express.json());


// CRUD de usuarios internos de grupo GREHCE

// 1 Para rear el usuario
app.post('/usuarios/registrar', validarUsuarios, async (req, res) => {
  console.log('Body recibido en microservicio usuarios:', req.body);
  try {
    const db = getDb();
    const { nombre, apellidos, telefono, email, password, rol } = req.body;

    //  Verificar email único
    const existe = await db.collection('usuarios').findOne({ email });
    if (existe) {
      return res.status(409).json({ message: 'Ya existe un usuario con ese correo' });
    }

    // Hash de de la contraseña
    const hash = await bcrypt.hash(password, 10);

    // Insertar en la colección
    const nuevo = {
      nombre,
      apellidos,
      telefono,
      email,
      password: hash,// (sin hash por el momento)
      rol,
      creadoEn: new Date()
    };
    const result = await db.collection('usuarios').insertOne(nuevo);

    res.status(201).json({
      message: 'Usuario interno registrado correctamente',
      id: result.insertedId
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    res.status(500).json({ message: 'Error interno al registrar usuario' });
  }
});

// 2 Listar todos sin contraseña
app.get('/usuarios', async (req, res) => {
  try {
    const db = getDb();
    const lista = await db
      .collection('usuarios')
      .find({}, { projection: { password: 0 } })
      .toArray();
    res.json(lista);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ message: 'Error interno al obtener usuarios' });
  }
});


// // 3 Obtener un usuario por ID
app.get('/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: 'ID inválido' });

  try {
    const db = getDb();
    const user = await db
      .collection('usuarios')
      .findOne({ _id: new ObjectId(id) }, { projection: { password: 0 } });
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
    res.json(user);
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({ message: 'Error interno al obtener usuario' });
  }
});

// 4 ctualizar el  usuario
app.put('/usuarios/:id', validarUsuarios, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: 'ID inválido' });

  try {
    const db = getDb();
    const { nombre, apellidos, telefono, email, password, rol } = req.body;

    // Campos a actualizar
    const actualizaciones = { nombre, apellidos, telefono, email, rol };

    // Si vino password, re-hashear
    if (password) {
      if (password.length < 8) {
        return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres' });
      }
      actualizaciones.password = await bcrypt.hash(password, 10);
    }

    const result = await db
      .collection('usuarios')
      .updateOne({ _id: new ObjectId(id) }, { $set: actualizaciones });

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado para actualizar' });
    }

    res.json({ message: 'Usuario actualizado correctamente' });
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({ message: 'Error interno al actualizar usuario' });
  }
});


// 5 Eliminar usuario
app.delete('/usuarios/eliminar', async (req, res) => {
  const { id } = req.body;
  const { ObjectId } = require('mongodb');

  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'ID inválido o no proporcionado' });
  }

  try {
    const db = getDb();
    const result = await db.collection('usuarios').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado para eliminar' });
    }

    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({ message: 'Error interno al eliminar usuario' });
  }
});


// Iniciar servidor
const PORT = process.env.PORT_Usuarios || 3003;
connectToMongo().then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor de Usuarios corriendo en el puerto ${PORT}`);
  });
});



