(() => {
  if (window !== window.top) return;
  const [, room] = location.pathname.match(/\/(carta|album|mapa|hoy|juegos|frasco)\/(?:index\.html)?$/) ?? [];
  if (room) location.replace(`../#dentro/${room}${location.hash.replace('#', '/')}`);
  else if (location.hash.startsWith('#dentro')) document.documentElement.dataset.inside = '';
})();
