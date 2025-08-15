const { ObjectId } = require('mongodb');

// middleware para validar payload de usuario interno CREHCE

module.exports = (req, res, next) => {
  const { nombre, apellidos, telefono, email, password, rol } = req.body;

  if (!nombre || !apellidos || !telefono || !email || !password || !rol) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios' });
  }

  // validación básica para el email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Formato de email inválido' });
  }

  if (password.length < 12) {
    return res.status(400).json({ message: 'La contraseña debe tener al menos 12 caracteres' });
  }

  const rolesValidos = ['Administrador', 'Capturista'];
  if (!rolesValidos.includes(rol)) {
    return res.status(400).json({ message: `El rol debe ser uno de: ${rolesValidos.join(', ')}` });
  }

  next();
};
