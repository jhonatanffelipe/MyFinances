/**
 * Seletor de arquivos do Android (Downloads, Drive...). Sem filtro por tipo: muitos apps
 * salvam CSV e SQLite com um tipo genérico e o Android os deixaria apagados na lista.
 */
export function pickFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    const done = (file: File | null) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener('change', () => done(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => done(null));
    document.body.appendChild(input);
    input.click();
  });
}
