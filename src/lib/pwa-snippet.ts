// Отдельный файл без "use client", и так должно остаться. Строка нужна
// скрипту в <head> (SiteShell). Пока она лежала в клиентском lib/pwa, сервер
// отдавал вместо текста ссылку на клиентский файл: <head> ждал загрузки
// скриптов, React начинал <body> не с того места и перерисовывал страницу
// целиком (ошибка #418, плавающая, на медленной связи).

/** Слушатель, который надо повесить до гидратации: событие приходит один раз. */
export const BIP_SNIPPET =
  "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__hdkvBip=e;dispatchEvent(new Event('hdkv:bip'))});addEventListener('appinstalled',function(){window.__hdkvBip=null;dispatchEvent(new Event('hdkv:bip'))})";
