const { pingUrl } = require('../services/ping');

describe('pingUrl', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  test('renvoie up pour une réponse HTTP 200', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
    });

    const result = await pingUrl('https://sepefrei.fr', 5000);

    expect(result.status).toBe('up');
    expect(result.statusCode).toBe(200);
    expect(typeof result.responseMs).toBe('number');
  });

  test('renvoie down pour une réponse HTTP 503', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 503,
    });

    const result = await pingUrl('https://sepefrei.fr', 5000);

    expect(result.status).toBe('down');
    expect(result.statusCode).toBeNull();
    expect(typeof result.responseMs).toBe('number');
  });

  test('renvoie down et statusCode: null lorsque fetch est rejeté', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    const result = await pingUrl('https://sepefrei.fr', 5000);

    expect(result.status).toBe('down');
    expect(result.statusCode).toBeNull();
    expect(typeof result.responseMs).toBe('number');
  });
});