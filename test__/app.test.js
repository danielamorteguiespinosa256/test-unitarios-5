const request = require('supertest');
const { app, resetContacts } = require('../src/app');

describe('API de Contactos - Con Todas las Mejoras Integradas (1-5)', () => {
  
  beforeEach(() => {
    resetContacts();
  });

  // --- TESTS GET & FILTROS (Originales + Mejora 3) ---
  it('GET /api/contacts devuelve status 200 y todos los contactos', async () => {
    const response = await request(app).get('/api/contacts');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);
  });

  it('GET /api/contacts con query ?search filtra por nombre o email (Mejora 3)', async () => {
    const response = await request(app).get('/api/contacts?search=jane');
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(1);
    expect(response.body[0].name).toBe('Jane Doe');
  });

  it('GET /api/contacts con query ?favorite=true filtra favoritos (Mejora 3)', async () => {
    const response = await request(app).get('/api/contacts?favorite=true');
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(1);
    expect(response.body[0].id).toBe(1);
  });

  it('GET /api/contacts/:id devuelve el contacto correcto', async () => {
    const response = await request(app).get('/api/contacts/1');
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('John Doe');
  });

  it('GET /api/contacts/:id devuelve 404 para un ID inexistente', async () => {
    const response = await request(app).get('/api/contacts/999');
    expect(response.status).toBe(404);
  });

  // --- TESTS POST & VALIDACIONES (Originales + Mejora 1 y 2) ---
  it('POST /api/contacts crea el contacto y devuelve 201 con la nueva estructura', async () => {
    const newContact = { name: 'Alice Smith', email: 'alice@example.com', phone: '55555' };
    const response = await request(app).post('/api/contacts').send(newContact);
    
    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id', 3);
    expect(response.body.name).toBe('Alice Smith');
    expect(response.body.favorite).toBe(false);
    expect(response.body).toHaveProperty('createdAt');
  });

  it('POST /api/contacts devuelve 400 si falta el name o está vacío (Mejora 1)', async () => {
    const response = await request(app).post('/api/contacts').send({ email: 'test@test.com' });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('El campo name es requerido.');
  });

  it('POST /api/contacts devuelve 400 si el email no tiene un formato válido (Mejora 1)', async () => {
    const response = await request(app).post('/api/contacts').send({ name: 'Bad Email', email: 'invalid-email@' });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('El formato del email es inválido.');
  });

  it('POST /api/contacts devuelve 409 si el email ya está registrado (Mejora 2)', async () => {
    const response = await request(app).post('/api/contacts').send({ name: 'Clon', email: 'JOHN@example.com' });
    expect(response.status).toBe(409);
    expect(response.body.error).toBe('Ya existe un contacto con ese email.');
  });

  // --- TESTS PUT (Actualizaciones) ---
  it('PUT /api/contacts/:id actualiza correctamente los campos enviados', async () => {
    const response = await request(app).put('/api/contacts/1').send({ name: 'John Updated' });
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('John Updated');
    expect(response.body.email).toBe('john@example.com');
  });

  // --- TESTS PATCH (Mejora 4) ---
  it('PATCH /api/contacts/:id/favorite alterna el estado favorite (Mejora 4)', async () => {
    const res1 = await request(app).patch('/api/contacts/1/favorite');
    expect(res1.status).toBe(200);
    expect(res1.body.favorite).toBe(false);

    const res2 = await request(app).patch('/api/contacts/2/favorite');
    expect(res2.status).toBe(200);
    expect(res2.body.favorite).toBe(true);
  });

  it('PATCH /api/contacts/:id/favorite devuelve 404 para un ID inexistente (Mejora 4)', async () => {
    const response = await request(app).patch('/api/contacts/999/favorite');
    expect(response.status).toBe(404);
  });

  // --- TESTS DELETE ---
  it('DELETE /api/contacts/:id elimina el contacto y devuelve confirmación', async () => {
    const response = await request(app).delete('/api/contacts/1');
    expect(response.status).toBe(200);
    
    const check = await request(app).get('/api/contacts/1');
    expect(check.status).toBe(404);
  });

  it('DELETE /api/contacts/:id devuelve 404 para ID inexistente', async () => {
    const response = await request(app).delete('/api/contacts/999');
    expect(response.status).toBe(404);
  });

  // --- 🔷 TESTS MIDDLEWARE DE ERROR (Mejora 5) ---
  it('Debe capturar rutas inexistentes devolviendo JSON uniforme y status 404 (Mejora 5)', async () => {
    const response = await request(app).get('/api/ruta-que-no-existe');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 404,
      error: 'Ruta no encontrada.'
    });
  });
});