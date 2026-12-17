const { performance } = require('perf_hooks');

/**
 * Teste la disponibilité d'une URL avec un délai maximum (timeout).
 * @param {string} url
 * @param {number} [timeoutMs=5000]
 * @returns {Promise<{ status: 'up' | 'down', statusCode: number | null, responseMs: number }>}
 */
async function pingUrl(url, timeoutMs = 5000) {
  const start = performance.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
    });

    const responseMs = Math.round(performance.now() - start);

    // Un code < 500 indique que le serveur a répondu
    if (response.status < 500) {
      return {
        status: 'up',
        statusCode: response.status,
        responseMs,
      };
    }

    // Réponse 5xx considérée comme indisponible
    return {
      status: 'down',
      statusCode: null,
      responseMs,
    };
  } catch (_err) {
    // Erreur réseau, DNS, SSL ou abort dû au timeout
    const responseMs = Math.round(performance.now() - start);
    return {
      status: 'down',
      statusCode: null,
      responseMs,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = { pingUrl };