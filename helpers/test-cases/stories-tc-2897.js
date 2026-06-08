/**
 * Test IT TC-2897: Fun&Sun Mobile → Master → Сторис.
 *
 * Автоматизируем: карусель, открытие, «Показать больше», «Выбрать тур» → выдача.
 * Не автоматизируем: LIVE / прямой эфир, лайки.
 *
 * @see tests/stories/stories-carousel.spec.js
 */
export const STORIES_TC = {
  id: '2897',
  name: 'Сторис на главном экране (вкладка «Поиск»)',
  precondition: 'Пользователь находится во вкладке поиск',
};
