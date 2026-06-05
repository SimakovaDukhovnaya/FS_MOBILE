import { BaseScreen } from '../base.screen.js';

/**
 * Экран бронирования.
 * Замените селекторы после съёма локаторов в Appium Inspector.
 */
export class BookingScreen extends BaseScreen {
  get elements() {
    return {
      dateField: '~booking_date',
      guestsField: '~guests_count',
      confirmButton: 'id:btn_confirm',
      confirmationNumber: 'id:booking_number',
      successMessage: 'android=new UiSelector().textContains("Бронирование")',
    };
  }

  /**
   * @param {string} date — формат зависит от UI (например 2026-06-10)
   */
  async selectDate(date) {
    await this.click(this.elements.dateField);
    await this.click(this.locator('~date_{date}', { date }));
  }

  /**
   * @param {number} count
   */
  async setGuests(count) {
    await this.type(this.elements.guestsField, String(count));
  }

  /**
   * @param {{ name: string, phone: string, email?: string }} guest
   */
  async fillGuestData(guest) {
    await this.type('~guest_name', guest.name);
    await this.type('~guest_phone', guest.phone);
    if (guest.email) {
      await this.type('~guest_email', guest.email);
    }
  }

  async confirmBooking() {
    await this.click(this.elements.confirmButton);
  }

  /**
   * @returns {Promise<string>}
   */
  async getConfirmationNumber() {
    return this.getText(this.elements.confirmationNumber);
  }

  async waitForSuccess(timeout = 20000) {
    const message = await this.$(this.elements.successMessage);
    await message.waitForDisplayed({ timeout });
  }
}
