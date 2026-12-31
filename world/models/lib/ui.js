// Keeps the middle of a full-screen picture in the middle of the room between the head and the panel.
const head = document.getElementById('head'), panel = document.getElementById('panel');
const seen = new ResizeObserver(() => {
  const up = (head.offsetHeight - panel.offsetHeight) / 2;
  for (const e of document.querySelectorAll('#c, #labs')) e.style.translate = `0 ${up}px`;
  document.documentElement.style.setProperty('--head-h', head.offsetHeight + 'px');
  document.documentElement.style.setProperty('--panel-h', panel.offsetHeight + 'px');
});
seen.observe(head); seen.observe(panel);
