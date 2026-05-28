const express = require('express');
const app = express();

app.use(express.json());

// Estado en memoria
let contacts = [];
let nextId = 1;

// --- SECCIÓN DE VALIDACIONES (MEJORA 1) ---
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact({ name, email }) {
  if (!name || name.trim() === '') {
    return { valid: false, error: 'El campo name es requerido.' };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { valid: false, error: 'El formato del email es inválido.' };
  }
  return { valid: true };
}

// Función para reiniciar el estado (crucial para los tests)
const resetContacts = () => {
  contacts = [
    { 
      id: 1, 
      name: "John Doe", 
      email: "john@example.com", 
      phone: "123456",
      favorite: true,
      createdAt: new Date().toISOString()
    },
    { 
      id: 2, 
      name: "Jane Doe", 
      email: "jane@example.com",
      phone: null,
      favorite: false,
      createdAt: new Date().toISOString()
    }
  ];
  nextId = 3;
};

// Inicializamos datos por defecto
resetContacts();

// --- RUTAS ---

// GET /api/contacts — MEJORA 3 (Búsqueda y filtrado con query params)
app.get('/api/contacts', (req, res) => {
  const { search, favorite } = req.query;
  let result = [...contacts];

  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    result = result.filter(
      c => c.name.toLowerCase().includes(q) ||
           c.email.toLowerCase().includes(q)
    );
  }

  if (favorite === 'true') {
    result = result.filter(c => c.favorite === true);
  }

  res.status(200).json(result);
});

// GET /api/contacts/:id
app.get('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado' });
  }
  res.status(200).json(contact);
});

// POST /api/contacts — MEJORA 1 y MEJORA 2 (Validación por Regex y Email Duplicado 409)
app.post('/api/contacts', (req, res) => {
  const { name, email, phone } = req.body;

  const validation = validateContact({ name, email });
  if (!validation.valid) {
    return res.status(400).json({ status: 400, error: validation.error });
  }

  const duplicate = contacts.find(
    c => c.email.toLowerCase() === email.toLowerCase()
  );
  if (duplicate) {
    return res.status(409).json({ status: 409, error: 'Ya existe un contacto con ese email.' });
  }

  const newContact = {
    id: nextId++,
    name: name.trim(),
    email: email.toLowerCase(),
    phone: phone?.trim() || null,
    favorite: false,
    createdAt: new Date().toISOString(),
  };

  contacts.push(newContact);
  res.status(201).json(newContact);
});

// PUT /api/contacts/:id — Actualización parcial con control de duplicados y status
app.put('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado' });
  }

  const { name, email, phone, favorite } = req.body;

  const nameToValidate = name !== undefined ? name : contact.name;
  const emailToValidate = email !== undefined ? email : contact.email;

  const validation = validateContact({ name: nameToValidate, email: emailToValidate });
  if (!validation.valid) {
    return res.status(400).json({ status: 400, error: validation.error });
  }

  // Deduplicación en edición (Bloque E): que no use el correo de OTRO contacto diferente
  if (email !== undefined) {
    const duplicate = contacts.find(
      c => c.email.toLowerCase() === email.toLowerCase() && c.id !== contact.id
    );
    if (duplicate) {
      return res.status(409).json({ status: 409, error: 'Ya existe un contacto con ese email.' });
    }
  }

  if (name !== undefined) contact.name = name.trim();
  if (email !== undefined) contact.email = email.toLowerCase();
  if (phone !== undefined) contact.phone = phone?.trim() || null;
  if (favorite !== undefined) contact.favorite = !!favorite;

  res.status(200).json(contact);
});

// PATCH /api/contacts/:id/favorite — MEJORA 4 (Toggle semántico de favorito)
app.patch('/api/contacts/:id/favorite', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado.' });
  }
  
  contact.favorite = !contact.favorite;
  res.status(200).json(contact);
});

// DELETE /api/contacts/:id
app.delete('/api/contacts/:id', (req, res) => {
  const index = contacts.findIndex(c => c.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado' });
  }

  contacts.splice(index, 1);
  res.status(200).json({ message: 'Contacto eliminado correctamente' });
});

// 🔷 --- MIDDLEWARES DE ERROR CENTRALIZADOS (MEJORA 5) ---

// 1. Ruta no encontrada (404 genérico)
app.use((req, res) => {
  res.status(404).json({ status: 404, error: 'Ruta no encontrada.' });
});

// 2. Manejador de errores inesperados (500)
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.error(err.stack);
  }
  res.status(500).json({ status: 500, error: 'Error interno del servidor.' });
});

module.exports = { app, resetContacts };