import type { ComponentType } from 'react';

/**
 * O que muda nas telas entre o desktop (Electron) e o tablet (`tablet/`, que reaproveita
 * este código). O padrão é o desktop; o tablet chama `setPlatform` antes de renderizar.
 */
export interface Platform {
  id: 'desktop' | 'tablet';
  /** "neste computador" / "neste tablet" */
  here: string;
  /** "Este computador" / "Este tablet" */
  thisDevice: string;
  /** Primeiro acesso lendo o QR do computador com a câmera (só no tablet). */
  ConnectByQr?: ComponentType;
}

export let platform: Platform = {
  id: 'desktop',
  here: 'neste computador',
  thisDevice: 'Este computador',
};

export function setPlatform(next: Platform) {
  platform = next;
}
