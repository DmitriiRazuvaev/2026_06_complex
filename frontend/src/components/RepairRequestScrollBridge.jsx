import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { smartScrollTo } from "../utils/smartScrollTo";

/**
 * Слушатель события от статичной кнопки «Получить помощь» в public/index.html.
 * Кнопка диспатчит CustomEvent('app:scroll-to-repair-request'), а мы:
 *  - если уже на главной — вызываем smartScrollTo;
 *  - иначе — переходим на главную с state.scrollTo, чтобы Header выполнил скролл
 *    после монтирования (как делают остальные кнопки в приложении).
 *
 * Также выставляем window.__appScrollToRepairRequestReady = true, чтобы
 * HTML-скрипт знал: React готов, можно не использовать фоллбек.
 */
export default function RepairRequestScrollBridge() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.__appScrollToRepairRequestReady = true;

    const handler = () => {
      if (location.pathname !== "/") {
        navigate("/", { state: { scrollTo: "repair-request" } });
      } else {
        smartScrollTo("repair-request");
      }
    };

    window.addEventListener("app:scroll-to-repair-request", handler);
    return () => {
      window.removeEventListener("app:scroll-to-repair-request", handler);
      window.__appScrollToRepairRequestReady = false;
    };
  }, [navigate, location.pathname]);

  return null;
}
