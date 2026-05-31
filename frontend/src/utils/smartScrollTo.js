/**
 * smartScrollTo — умный скролл к элементу с поддержкой lazy-loaded секций.
 *
 * Проблема: компоненты ниже первого экрана (RepairRequestForm, Footer)
 * обёрнуты в <LazyLoad> и появляются в DOM только когда IntersectionObserver
 * фиксирует приближение к viewport. Прямой document.getElementById() вернёт null
 * пока секция не отрендерена.
 *
 * Решение: если элемент не найден — прокручиваем страницу вниз (чтобы IntersectionObserver
 * сработал и lazy-секция отрендерилась), затем polling-ом ждём появления элемента и
 * докручиваем плавно к нему.
 *
 * @param {string}  sectionId           — id элемента, к которому надо проскроллить
 * @param {Object}  [options]
 * @param {number}  [options.maxWaitMs=3000]  — макс. время ожидания появления элемента
 * @param {number}  [options.pollIntervalMs=80] — интервал проверки
 */
export function smartScrollTo(sectionId, options = {}) {
  const { maxWaitMs = 3000, pollIntervalMs = 80 } = options;

  if (!sectionId || typeof document === "undefined") return;

  // 1. Если элемент уже в DOM — просто скроллим
  const existing = document.getElementById(sectionId);
  if (existing) {
    existing.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  // 2. Иначе: прокручиваем страницу почти в самый низ — это разбудит
  //    IntersectionObserver у LazyLoad-обёрток below-the-fold.
  //    Используем мгновенный скролл (без анимации), чтобы быстро дойти.
  const scrollTarget = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight - 200
  );
  window.scrollTo({ top: scrollTarget, behavior: "auto" });

  // 3. Поллим, ждём появления элемента
  const startedAt = performance.now();
  const interval = setInterval(() => {
    const el = document.getElementById(sectionId);
    if (el) {
      clearInterval(interval);
      // Дополнительный rAF — даём React закончить рендер
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (performance.now() - startedAt > maxWaitMs) {
      clearInterval(interval);
      // Фоллбэк: если так и не появилось — оставляем пользователя там, где он есть.
      // (Это не должно случиться в нормальной ситуации.)
    }
  }, pollIntervalMs);
}

export default smartScrollTo;
