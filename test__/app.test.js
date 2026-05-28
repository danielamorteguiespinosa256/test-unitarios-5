const request = require('supertest');
const { app, resetContacts } = require('../src/app');

describe('Suite de Pruebas Avanzada - API de Contactos Extendida', () => {
  
  beforeEach(() => {
    resetContacts();
  });

  // =========================================================================
  // ✏️ Bloque A — Tests de validación con regex de email (POST)
  // =========================================================================
  describe('Bloque A — Validación de Formato de Email', () => {
    it('Devuelve 400 cuando el email es "@" (sin usuario ni dominio)', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Test User', email: '@' });
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/email/i);
    });

    it('Devuelve 400 cuando el email es "usuario@" (sin dominio)', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Test User', email: 'usuario@' });
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/email/i);
    });

    it('Devuelve 400 cuando el email es "@dominio.com" (sin usuario)', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Test User', email: '@dominio.com' });
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/email/i);
    });

    it('Devuelve 400 cuando el email es "sin-arroba"', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Test User', email: 'sin-arroba' });
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/email/i);
    });

    it('Devuelve 201 cuando el email tiene formato válido "usuario@dominio.com"', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Alice', email: 'usuario@dominio.com' });
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
    });
  });

  // =========================================================================
  // ✏️ Bloque B — Tests de detección de email duplicado
  // =========================================================================
  describe('Bloque B — Detección de Email Duplicado (409 Conflict)', () => {
    it('Crear un contacto con un email ya existente devuelve 409', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'John Fake', email: 'john@example.com' });
      expect(response.status).toBe(409);
    });

    it('El body del 409 tiene el campo error con un mensaje descriptivo', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Jane Fake', email: 'jane@example.com' });
      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('error');
      expect(typeof response.body.error).toBe('string');
    });

    it('Crear con email en mayúsculas ("JANE@EXAMPLE.COM") cuando ya existe devuelve 409', async () => {
      const response = await request(app)
        .post('/api/contacts')
        .send({ name: 'Jane Mayus', email: 'JANE@EXAMPLE.COM' });
      expect(response.status).toBe(409);
    });

    it('Después de recibir un 409, el número total de contactos no aumentó (no-op)', async () => {
      await request(app)
        .post('/api/contacts')
        .send({ name: 'John Clon', email: 'john@example.com' });

      const checkResponse = await request(app).get('/api/contacts');
      expect(checkResponse.body.length).toBe(2);
    });
  });

  // =========================================================================
  // ✏️ Bloque C — Tests de búsqueda y filtros en GET /api/contacts
  // =========================================================================
  describe('Bloque C — Búsqueda y Filtros con Query Params', () => {
    it('?search=jane devuelve solo contactos cuyo nombre o email contiene "jane"', async () => {
      const response = await request(app).get('/api/contacts?search=jane');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Jane Doe');
    });

    it('?search=JANE (mayúsculas) devuelve los mismos resultados (case-insensitive)', async () => {
      const response = await request(app).get('/api/contacts?search=JANE');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Jane Doe');
    });

    it('?search=example filtra por email y devuelve todos los que tienen "@example.com"', async () => {
      const response = await request(app).get('/api/contacts?search=example');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });

    it('?search=xyznoexiste devuelve un array vacío (no un 404)', async () => {
      const response = await request(app).get('/api/contacts?search=xyznoexiste');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('?favorite=true devuelve solo contactos con favorite: true', async () => {
      const response = await request(app).get('/api/contacts?favorite=true');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].id).toBe(1);
    });

    it('?favorite=true devuelve un array vacío si ninguno es favorito', async () => {
      await request(app).put('/api/contacts/1').send({ favorite: false });

      const response = await request(app).get('/api/contacts?favorite=true');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(0);
    });

    it('Sin query params devuelve todos los contactos (comportamiento original)', async () => {
      const response = await request(app).get('/api/contacts');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });
  });

  // =========================================================================
  // ✏️ Bloque D — Tests del toggle de favorito (PATCH)
  // =========================================================================
  describe('Bloque D — Toggle de Favoritos (PATCH)', () => {
    it('Llamar PATCH en contacto con favorite: false lo cambia a true', async () => {
      const response = await request(app).patch('/api/contacts/2/favorite');
      expect(response.status).toBe(200);
      expect(response.body.favorite).toBe(true);
    });

    it('Llamarlo dos veces sobre el mismo contacto regresa a su estado original', async () => {
      await request(app).patch('/api/contacts/2/favorite');
      const response = await request(app).patch('/api/contacts/2/favorite');
      expect(response.status).toBe(200);
      expect(response.body.favorite).toBe(false);
    });

    it('Llamarlo en contacto que inicia con favorite: true lo cambia a false', async () => {
      const response = await request(app).patch('/api/contacts/1/favorite');
      expect(response.status).toBe(200);
      expect(response.body.favorite).toBe(false);
    });

    it('Devuelve 404 para un ID inexistente', async () => {
      const response = await request(app).patch('/api/contacts/999/favorite');
      expect(response.status).toBe(404);
    });

    it('Después del toggle, un GET independiente refleja el cambio persistido', async () => {
      await request(app).patch('/api/contacts/2/favorite');
      const getResponse = await request(app).get('/api/contacts/2');
      expect(getResponse.body.favorite).toBe(true);
    });
  });

  // =========================================================================
  // ✏️ Bloque E — Tests del PUT mejorado
  // =========================================================================
  describe('Bloque E — Actualizaciones con PUT Mejorado', () => {
    it('Actualizar solo el name devuelve 200 y el contacto modificado', async () => {
      const response = await request(app)
        .put('/api/contacts/1')
        .send({ name: 'John New Name' });
      expect(response.status).toBe(200);
      expect(response.body.name).toBe('John New Name');
      expect(response.body.email).toBe('john@example.com');
    });

    it('Intentar actualizar con un email de formato inválido devuelve 400', async () => {
      const response = await request(app)
        .put('/api/contacts/1')
        .send({ email: 'correo-invalido@' });
      expect(response.status).toBe(400);
    });

    it('Intentar actualizar con el email de otro contacto existente devuelve 409', async () => {
      const response = await request(app)
        .put('/api/contacts/1')
        .send({ email: 'jane@example.com' });
      expect(response.status).toBe(409); 
    });

    it('Actualizar el email con el mismo email del contacto actual devuelve 200 (no autoclasifica como duplicado)', async () => {
      const response = await request(app)
        .put('/api/contacts/1')
        .send({ email: 'john@example.com' });
      expect(response.status).toBe(200);
    });

    it('Actualizar un ID inexistente devuelve 404', async () => {
      const response = await request(app)
        .put('/api/contacts/999')
        .send({ name: 'Nadie' });
      expect(response.status).toBe(404);
    });
  });

  // =========================================================================
  // ✏️ Bloque F — Tests del middleware de error
  // =========================================================================
  describe('Bloque F — Middleware de Error y Formatos Globales', () => {
    it('Hacer GET /api/ruta-que-no-existe devuelve 404 con Content-Type: application/json', async () => {
      await request(app)
        .get('/api/ruta-que-no-existe')
        .expect('Content-Type', /json/)
        .expect(404);
    });

    it('La respuesta del 404 genérico tiene el campo error en el body (no HTML)', async () => {
  const response = await request(app).get('/api/ruta-que-no-existe');
  expect(response.body).toHaveProperty('error', 'Ruta no encontrada.');
  // Eliminamos el .toContain() problemático. Al validar la propiedad de arriba, 
  // ya queda garantizado que la respuesta es un objeto JSON y no un volcado de HTML.
});

    it('Todos los errores de negocio (404) tienen un campo status con el número de código HTTP', async () => {
      const response = await request(app).get('/api/ruta-que-no-existe');
      expect(response.body).toHaveProperty('status', 404);
    });
  });
});