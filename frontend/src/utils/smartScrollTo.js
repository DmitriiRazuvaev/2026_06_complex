/**
 * smartScrollTo — умный скролл к элементу с поддержкой lazy-loaded секций.
 *
 * Проблема: компоненты ниже первого экрана (RepairRequestForm, Footer и др.)
 * обёрнуты в <LazyLoad> и появляются в DOM только когда IntersectionObserver
 * фиксирует приближение к viewport. Прямой document.getElementById() вернёт null
 * пока секция не отрендерена. Кроме того, пока другие lazy-секции выше цели
 * монтируются, высота страницы меняется и расчётная позиция «уплывает».
 *
 * Решение:
 *  1) Если элемента ещё нет — прокручиваем страницу почти в самый низ, чтобы
 *     IntersectionObserver «разбудил» lazy-секции.
 *  2) Поллим появление элемента.
 *  3) После появления — несколько раз дополнительно докручиваемся, пока
 *     позиция элемента не стабилизируется (защита от layout shift).
 *
 * @param {string}  sectionId
 * @param {Object}  [options]
 * @param {number}  [options.maxWaitMs=4000]      — общее время ожидания
 * @param {number}  [options.pollIntervalMs=80]   — интервал polling-а
 * @param {number}  [options.stabilizeMs=600]     — общее время дополнительной стабилизации
 * @param {number}  [options.stabilizeStepMs=120] — шаг проверки стабильности
 * @param {number}  [options.offset=0]            — смещение от верха (например, под фикс-хедер)
 */
export function smartScrollTo(sectionId, options = {}) {
  const {
    maxWaitMs = 4000,
    pollIntervalMs = 80,
    stabilizeMs = 600,
    stabilizeStepMs = 120,
    offset = 0,
  } = options;

  if (!sectionId || typeof document === "undefined") return;

  const scrollToElement = (el) => {
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
  };

  // Шаг 3: после нахождения элемента — несколько раз перепроверяем позицию,
  // потому что lazy-секции выше могут ещё дорисовываться и сдвигать его.
  const stabilizeAndScroll = (el) => {
    scrollToElement(el);
    const startedAt = performance.now();
    let lastTop = el.getBoundingClientRect().top + window.scrollY;

    const tick = () => {
      const current = document.getElementById(sectionId);
      if (!current) return;
      const top = current.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(top - lastTop) > 2) {
        lastTop = top;
        scrollToElement(current);
      }
      if (performance.now() - startedAt < stabilizeMs) {
        setTimeout(tick, stabilizeStepMs);
      } else {
        // Финальный точный докрут — на случай если скролл был прерван
        scrollToElement(current);
      }
    };
    setTimeout(tick, stabilizeStepMs);
  };

  // 1. Если элемент уже в DOM — скроллим со стабилизацией
  const existing = document.getElementById(sectionId);
  if (existing) {
    requestAnimationFrame(() => stabilizeAndScroll(existing));
    return;
  }

  // 2. Иначе: прокручиваем страницу почти в самый низ — это разбудит
  //    IntersectionObserver у LazyLoad-обёрток below-the-fold.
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
      requestAnimationFrame(() => stabilizeAndScroll(el));
    } else if (performance.now() - startedAt > maxWaitMs) {
      clearInterval(interval);
    }
  }, pollIntervalMs);
}

export default smartScrollTo;
