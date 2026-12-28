/* Tiny loader: no engine or gameplay assets are requested until someone opens the game. */
(() => {
  const root = document.getElementById('lagoRun');
  if (!root) return;
  const open = document.getElementById('lrOpen');
  const panel = document.getElementById('lrPanel');
  const close = document.getElementById('lrClose');
  const status = document.getElementById('lrStatus');
  let loading;
  open.addEventListener('click', async () => {
    open.hidden = true;
    open.setAttribute('aria-expanded','true');
    panel.hidden = false;
    close.focus();
    if (!loading) {
      status.textContent = 'Carregando jogo…';
      document.getElementById('lrOverlay').hidden = false;
      loading = new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = './lago-run.js';
        script.onload = () => resolve();
        script.onerror = () => {script.remove();reject(new Error('Game unavailable'));};
        document.head.append(script);
      }).then(() => window.LagoRun.mount(root)).catch(() => {
        loading = null;
        status.textContent = 'Jogo indisponível. Feche e tente novamente quando estiver online.';
      });
    }
    await loading;
    if (!panel.hidden) window.LagoRun?.open();
  });
  close.addEventListener('click', () => {
    window.LagoRun?.pause();
    panel.hidden = true;
    open.hidden = false;
    open.setAttribute('aria-expanded','false');
    open.focus();
  });
})();
