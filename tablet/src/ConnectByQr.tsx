import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Loader2, QrCode, UserCheck, UserPlus } from 'lucide-react';
import type { QrPreview } from '@myfinances/core';
import { ErrorBox, LinkButton, PrimaryButton, SecondaryButton, useAction } from '@desktop/components/ui';
import { useAppState } from '@desktop/contexts/AppStateContext';
import { appSession, deviceName } from './engine/session';

const SCAN_INTERVAL_MS = 200;

type Step = { name: 'intro' } | { name: 'scan' } | { name: 'who'; text: string; preview: QrPreview } | { name: 'waiting' };

/** Câmera traseira + jsQR. Chama `onCode` uma vez e desliga a câmera ao sair da tela. */
function Scanner({ onCode, onError }: { onCode: (text: string) => void; onError: (message: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onCode, onError });
  callbacks.current = { onCode, onError };

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

    const tick = () => {
      const video = videoRef.current;
      if (stopped || !video) return;
      if (video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
        if (code?.data) {
          stopped = true;
          callbacks.current.onCode(code.data);
          return;
        }
      }
      timer = setTimeout(tick, SCAN_INTERVAL_MS);
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (stopped || !videoRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        tick();
      } catch (err: any) {
        if (stopped) return;
        callbacks.current.onError(
          err?.name === 'NotAllowedError'
            ? 'Sem acesso à câmera. Libere em Configurações → Apps → MyFinances Tablet → Permissões, ou use um código de convite.'
            : 'Não foi possível abrir a câmera. Use um código de convite ou informe o banco manualmente.',
        );
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-sm aspect-square rounded-2xl overflow-hidden bg-slate-900">
      <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-[14%] border-4 border-white/90 rounded-3xl pointer-events-none" />
    </div>
  );
}

/** Primeiro acesso pelo QR do computador: "Sou eu" (sem senha) ou "Sou outra pessoa", como no celular. */
export function ConnectByQr() {
  const { apply } = useAppState();
  const [step, setStep] = useState<Step>({ name: 'intro' });
  const action = useAction();
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);

  const scan = () => {
    action.setError(null);
    setStep({ name: 'scan' });
  };

  const read = async (text: string) => {
    const preview = await action.run(() => appSession.readConnectionQr(text));
    if (cancelled.current) return;
    setStep(preview ? { name: 'who', text, preview } : { name: 'intro' });
  };

  const itsMe = (text: string) =>
    action.run(async () => {
      const result = await appSession.startPairing(text);
      if (result.mode === 'password') return; // sem a Edge Function: o AppSession já foi para o login
      setStep({ name: 'waiting' });
      cancelled.current = false;
      try {
        apply(await appSession.completePairing({ isCancelled: () => cancelled.current }));
      } catch (err) {
        if (cancelled.current) return;
        setStep({ name: 'intro' });
        throw err;
      }
    });

  const someoneElse = (text: string) => action.run(async () => apply(await appSession.useConnectionCode(text)));

  if (step.name === 'scan') {
    return (
      <div className="space-y-4 text-center">
        <Scanner
          onCode={read}
          onError={(message) => {
            action.setError(message);
            setStep({ name: 'intro' });
          }}
        />
        <p className="text-xs text-slate-500 flex items-center justify-center gap-2">
          {action.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {action.loading ? 'Conectando...' : 'Aponte para o QR na tela do computador.'}
        </p>
        <LinkButton onClick={() => setStep({ name: 'intro' })}>Cancelar</LinkButton>
      </div>
    );
  }

  if (step.name === 'who') {
    const by = step.preview.byName ?? 'quem gerou o QR';
    return (
      <div className="space-y-3">
        <ErrorBox message={action.error} />
        <p className="text-sm text-slate-600 text-center mb-2">
          <strong className="text-slate-900">{step.preview.familyName ?? 'Família'}</strong> · conectado por {by}. Quem vai usar este tablet?
        </p>
        <PrimaryButton onClick={() => itsMe(step.text)} loading={action.loading}>
          <UserCheck className="w-4 h-4" /> Sou eu ({by})
        </PrimaryButton>
        {step.preview.canInvite ? (
          <SecondaryButton onClick={() => someoneElse(step.text)} disabled={action.loading}>
            <UserPlus className="w-4 h-4" /> Sou outra pessoa da família
          </SecondaryButton>
        ) : (
          <p className="text-xs text-slate-500">Só quem administra a família gera QR para outra pessoa entrar. Peça um convite a ele.</p>
        )}
        {!step.preview.canPair && <p className="text-xs text-slate-500">"Sou eu" vai pedir a sua senha uma vez.</p>}
      </div>
    );
  }

  if (step.name === 'waiting') {
    return (
      <div className="text-center space-y-4 py-4">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mx-auto" />
        <p className="text-base font-bold text-slate-900">Confirme no computador</p>
        <p className="text-sm text-slate-500">
          Clique em <strong>Permitir</strong> no aviso que apareceu para conectar {deviceName()}. O pedido vale por 2 minutos.
        </p>
        <LinkButton
          onClick={() => {
            cancelled.current = true;
            setStep({ name: 'intro' });
          }}
        >
          Cancelar
        </LinkButton>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorBox message={action.error} />
      <ol className="text-xs text-slate-600 space-y-2 bg-slate-50 border border-slate-100 rounded-2xl p-4 list-decimal list-inside leading-relaxed">
        <li>
          No computador, abra o MyFinances em <strong>Membros → Conectar celular</strong>. O mesmo QR serve para o tablet.
        </li>
        <li>Toque no botão abaixo e aponte a câmera para o QR.</li>
      </ol>
      <PrimaryButton type="button" onClick={scan}>
        <QrCode className="w-4 h-4" /> Ler QR do computador
      </PrimaryButton>
    </div>
  );
}
