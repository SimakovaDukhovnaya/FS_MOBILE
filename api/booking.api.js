const baseUrl = process.env.API_BASE_URL?.replace(/\/$/, '') ?? '';

/**
 * Заготовка API-слоя для проверки бронирования на бэкенде.
 * Заполните эндпоинты под ваш staging API.
 */
export class BookingApi {
  /**
   * @param {string} bookingNumber
   * @returns {Promise<{ status: string, total?: number }>}
   */
  static async getStatus(bookingNumber) {
    if (!baseUrl) {
      throw new Error('API_BASE_URL не задан в .env — backend-проверки недоступны');
    }

    const response = await fetch(`${baseUrl}/bookings/${bookingNumber}`, {
      headers: BookingApi.#headers(),
    });

    if (!response.ok) {
      throw new Error(`Booking API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * @param {string} bookingId
   */
  static async cancel(bookingId) {
    if (!baseUrl) {
      throw new Error('API_BASE_URL не задан в .env — backend-проверки недоступны');
    }

    const response = await fetch(`${baseUrl}/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: BookingApi.#headers(),
    });

    if (!response.ok) {
      throw new Error(`Booking cancel error: ${response.status} ${response.statusText}`);
    }
  }

  static #headers() {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.API_TOKEN) {
      headers.Authorization = `Bearer ${process.env.API_TOKEN}`;
    }
    return headers;
  }
}
