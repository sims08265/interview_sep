process.env.DB_PATH = ':memory:';

jest.mock('../services/ping', () => ({
  pingUrl: jest.fn().mockResolvedValue({
    status: 'up',
    statusCode: 200,
    responseMs: 50,
  }),
}));

const request = require('supertest');
const app = require('../app');
const { stopScheduler } = require('../jobs/scheduler');

afterAll(() => {
  stopScheduler();
});

describe('API Watchdog', () => {
  test('GET /monitors renvoie 200 et les 6 sites initiaux', async () => {
    const res = await request(app).get('/monitors');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(6);
  });

  test('POST /monitors avec un site valide renvoie 201', async () => {
    const res = await request(app)
      .post('/monitors')
      .send({
        name: 'Status Page',
        url: 'https://status.sepefrei.fr',
        interval_sec: 30,
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Status Page');
    expect(res.body.url).toBe('https://status.sepefrei.fr/');
    expect(res.body.interval_sec).toBe(30);
  });

  test('POST /monitors avec une URL invalide renvoie 400', async () => {
    const res = await request(app)
      .post('/monitors')
      .send({
        name: 'Site invalide',
        url: 'pas-une-url-valide',
        interval_sec: 60,
      });

    expect(res.status).toBe(400);
  });

  test('GET /logs/999 renvoie 404 pour un site inexistant', async () => {
    const res = await request(app).get('/logs/999');

    expect(res.status).toBe(404);
  });

  test('GET /stats renvoie bien global et monitors', async () => {
    const res = await request(app).get('/stats');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('global');
    expect(res.body).toHaveProperty('monitors');
    expect(Array.isArray(res.body.monitors)).toBe(true);
    expect(typeof res.body.global.avgResponseMs).toBe('number');
  });
});