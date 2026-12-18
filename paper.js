(() => {
  const id = key => document.getElementById(key);
  const figures = {
    cycle: {
      title:'The ManiCycle loop',
      alt:'The coding agent connects task setup, demonstration collection, ACT training, rollout verification and policy improvement.',
      caption:'After task and workstation setup, the agent works between trials. The dashed path marks a hardware loop that still needs full validation.'
    },
  };
  const dialog = id('paper-view');
  const viewport = dialog.querySelector('.paper-viewport');
  const image = viewport.querySelector('img');
  let zoom = 1;
  function resize(value, target) {
    const focus = target || [(viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth, (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight];
    zoom = Math.max(1, Math.min(12, value));
    const fit = Math.min(viewport.clientWidth, viewport.clientHeight * (3300/1765));
    image.style.width = Math.round(fit * zoom) + 'px';
    viewport.scrollLeft = focus[0] * viewport.scrollWidth - viewport.clientWidth / 2;
    viewport.scrollTop = focus[1] * viewport.scrollHeight - viewport.clientHeight / 2;
    id('paper-minus').disabled = zoom === 1;
    id('paper-plus').disabled = zoom === 12;
    viewport.classList.toggle('enlarged', zoom > 1);
  }
  function openFigure(name) {
    const figure = figures[name];
    id('paper-title').textContent = figure.title;
    id('paper-caption').textContent = figure.caption;
    image.alt = figure.alt;
    image.style.aspectRatio = '3300 / 1765';
    image.src = 'assets/figures/' + name + '.png';
    dialog.showModal();
    resize(1, [.5,.5]);
  }
  document.querySelectorAll('[data-figure]').forEach(button => button.addEventListener('click', () => openFigure(button.dataset.figure)));
  id('paper-close').onclick = () => dialog.close();
  id('paper-fit').onclick = () => resize(1);
  id('paper-plus').onclick = () => resize(zoom * 1.65);
  id('paper-minus').onclick = () => resize(zoom / 1.65);
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  window.addEventListener('resize', () => { if (dialog.open) resize(zoom); });
  let drag;
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || zoom === 1) return;
    drag = [event.clientX + viewport.scrollLeft, event.clientY + viewport.scrollTop];
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || !viewport.hasPointerCapture(event.pointerId)) return;
    viewport.scrollTo(drag[0] - event.clientX, drag[1] - event.clientY);
  });
  viewport.addEventListener('lostpointercapture', () => { drag = null; });
})();
