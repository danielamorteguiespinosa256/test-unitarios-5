const request = require('supertest');
const { app, resetContacts } = require('../src/app');

describe('API de Contactos', () => {
  
  // Reinicia la base de datos en memoria antes de CADA test
  beforeEach(() => {
    resetContacts();
  });

  // 1. GET /api/contacts devuelve status 200 y un array
  it('GET /api/contacts devuelve status 200 y un array', async () => {
    const response = await request(app).get('/api/contacts');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);
  });

  // 2. GET /api/contacts/:id devuelve el contacto correcto
  it('GET /api/contacts/:id devuelve el contacto correcto', async () => {
    const response = await request(app).get('/api/contacts/1');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('id', 1);
    expect(response.body.name).toBe('John Doe');
  });

  // 3. GET /api/contacts/:id devuelve 404 para un ID inexistente
  it('GET /api/contacts/:id devuelve 404 para un ID inexistente', async () => {
    const response = await request(app).get('/api/contacts/999');
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  // 4. POST /api/contacts crea el contacto y devuelve 201
  it('POST /api/contacts crea el contacto y devuelve 201 con el objeto creado', async () => {
    const newContact = { name: 'Alice', email: 'alice@example.com', phone: '55555' };
    const response = await request(app)
      .post('/api/contacts')
      .send(newContact);
    
    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id', 3); // autoincremental
    expect(response.body.name).toBe('Alice');
  });

  // 5. POST /api/contacts devuelve 400 si falta el name
  it('POST /api/contacts devuelve 400 si falta el name', async () => {
    const invalidContact = { email: 'noname@example.com' };
    const response = await request(app)
      .post('/api/contacts')
      .send(invalidContact);
    
    expect(response.status).toBe(400);
  });

  // 6. POST /api/contacts devuelve 400 si el email no tiene @
  it('POST /api/contacts devuelve 400 si el email no tiene @', async () => {
    const invalidContact = { name: 'Bad Email', email: 'sin_arroba.com' };
    const response = await request(app)
      .post('/api/contacts')
      .send(invalidContact);
    
    expect(response.status).toBe(400);
  });

  // 7. PUT /api/contacts/:id actualiza correctamente los campos enviados
  it('PUT /api/contacts/:id actualiza correctamente los campos enviados', async () => {
    const updates = { name: 'John Updated' };
    const response = await request(app)
      .put('/api/contacts/1')
      .send(updates);
    
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('John Updated');
    expect(response.body.email).toBe('john@example.com'); // Mantiene el email previo
  });

  // 8. DELETE /api/contacts/:id elimina el contacto y devuelve confirmación
  it('DELETE /api/contacts/:id elimina el contacto y devuelve confirmación', async () => {
    const response = await request(app).delete('/api/contacts/1');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message');

    // Verificación extra: si intentamos buscarlo de nuevo, ya no debería existir
    const checkResponse = await request(app).get('/api/contacts/1');
    expect(checkResponse.status).toBe(404);
  });

  // 9. DELETE /api/contacts/:id devuelve 404 para ID inexistente
  it('DELETE /api/contacts/:id devuelve 404 para ID inexistente', async () => {
    const response = await request(app).delete('/api/contacts/999');
    expect(response.status).toBe(404);
  });
});