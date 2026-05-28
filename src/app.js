
const express = require('express');
const app = express();

app.use(express.json());

// Estado en memoria
let contacts = [];
let nextId = 1;

// Función para reiniciar el estado (crucial para los tests)
const resetContacts = () => {
  contacts = [
    { id: 1, name: "John Doe", email: "john@example.com", phone: "123456" },
    { id: 2, name: "Jane Doe", email: "jane@example.com" }
  ];
  nextId = 3; // El próximo ID será el 3
};

// Inicializamos los datos por defecto
resetContacts();

// --- RUTAS ---

// GET /api/contacts
app.get('/api/contacts', (req, res) => {
  res.status(200).json(contacts);
});

// GET /api/contacts/:id
app.get('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) {
    return res.status(404).json({ error: 'Contacto no encontrado' });
  }
  res.status(200).json(contact);
});

// POST /api/contacts
app.post('/api/contacts', (req, res) => {
  const { name, email, phone } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name y email son requeridos' });
  }

  if (!email.includes('@')) {
    return res.status(400).json({ error: 'El email debe contener @' });
  }

  const newContact = {
    id: nextId++,
    name,
    email,
    ...(phone && { phone }) // Solo agrega phone si existe
  };

  contacts.push(newContact);
  res.status(201).json(newContact);
});

// PUT /api/contacts/:id
app.put('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) {
    return res.status(404).json({ error: 'Contacto no encontrado' });
  }

  const { name, email, phone } = req.body;

  if (name) contact.name = name;
  if (email) {
    if (!email.includes('@')) {
      return res.status(400).json({ error: 'El email debe contener @' });
    }
    contact.email = email;
  }
  if (phone !== undefined) contact.phone = phone;

  res.status(200).json(contact);
});

// DELETE /api/contacts/:id
app.delete('/api/contacts/:id', (req, res) => {
  const index = contacts.findIndex(c => c.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Contacto no encontrado' });
  }

  contacts.splice(index, 1);
  res.status(200).json({ message: 'Contacto eliminado correctamente' });
});

// Exportamos la app y la función de reset de forma independiente
module.exports = { app, resetContacts };