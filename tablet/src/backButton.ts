import { App } from '@capacitor/app';

/** Botão/gesto "voltar": fecha o que estiver aberto, depois volta a tela e, no Dashboard, minimiza. */
export function installBackButton() {
  App.addListener('backButton', () => {
    const overlay = [...document.querySelectorAll<HTMLElement>('.MuiModal-root')].filter((el) => !el.classList.contains('MuiModal-hidden')).pop();
    if (overlay) {
      const target = overlay.querySelector<HTMLElement>('[role="dialog"], [role="menu"], [role="listbox"]') ?? overlay;
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return;
    }
    const nav = document.querySelector<HTMLElement>('[data-nav-overlay]');
    if (nav) {
      nav.click();
      return;
    }
    if (/^#?\/?$/.test(window.location.hash)) App.minimizeApp().catch(() => undefined);
    else window.history.back();
  }).catch(() => undefined);
}
