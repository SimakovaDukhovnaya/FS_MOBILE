import { BookingApi } from '../../api/booking.api.js';
import { check, step } from '../../helpers/steps.js';
import { BookingScreen } from '../../page-objects/index.js';

/**
 * Шаблон E2E-сценария бронирования.
 * Раскомментируйте и адаптируйте после настройки локаторов и API.
 */
describe.skip('Бронирование: happy path', () => {
  /** @type {string | undefined} */
  let bookingId;

  afterEach(async () => {
    if (bookingId && process.env.API_BASE_URL) {
      await BookingApi.cancel(bookingId);
      bookingId = undefined;
    }
  });

  it('успешное бронирование с проверкой на бэкенде', async () => {
    const booking = new BookingScreen();

    await step('Бронирование: заполнение формы', async () => {
      await booking.selectDate('2026-06-10');
      await booking.setGuests(2);
      await booking.fillGuestData({
        name: 'Test User',
        phone: '+79990000000',
        email: 'test@example.com',
      });
      await booking.confirmBooking();
      await booking.waitForSuccess();
    });

    await step('Бронирование: номер подтверждения', async () => {
      const bookingNumber = await booking.getConfirmationNumber();
      check('номер бронирования — только цифры', () => {
        expect(bookingNumber).toMatch(/^\d+$/);
      });

      if (process.env.API_BASE_URL) {
        const status = await BookingApi.getStatus(bookingNumber);
        check('статус бронирования на бэкенде — confirmed', () => {
          expect(status.status).toBe('confirmed');
        });
        bookingId = bookingNumber;
      }
    });
  });
});
