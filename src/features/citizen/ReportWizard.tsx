import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { CategoryBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { Dialog } from '../../components/m3/Dialog';
import { IconButton } from '../../components/m3/IconButton';
import { LinearProgress } from '../../components/m3/Progress';
import { TextArea } from '../../components/m3/TextField';
import { TopAppBar } from '../../components/m3/TopAppBar';
import { api } from '../../lib/api';
import { CATEGORIES, getCategory } from '../../lib/categories';
import { useOnline } from '../../lib/hooks';
import { useGoBack } from '../../lib/useGoBack';
import { submitReport } from '../../lib/outbox';
import { markOwnReport } from '../../lib/ownReports';
import { generateProtocol } from '../../lib/protocol';
import { redactPersonalData } from '../../lib/redact';
import type { CategoryId, Report } from '../../types';
import { Confirmation } from './Confirmation';
import { placeLabel } from '../../lib/place';
import { LocationStep, type LocationValue } from './LocationStep';
import { PhotoCard } from './PhotoCard';
import { SupportButton } from './SupportButton';
import { VoiceButton } from './VoiceButton';
import { friendlyError } from '../../lib/errors';

const TOTAL = 4;
const TITLES = ['Qual é o problema?', 'Tire ou escolha fotos', 'Onde fica?', 'Quer contar mais?'];
const MAX_DESCRIPTION = 500;

interface Sent {
  protocol: string;
  queued: boolean;
}

/** Registro guiado: 1 passo por tela, barra de progresso e acoes na zona do polegar (RF01). */
export default function ReportWizard() {
  const navigate = useNavigate();
  const online = useOnline();
  const routerLocation = useLocation();
  const goBack = useGoBack();
  // O passo fica no historico do navegador: o voltar do celular volta um passo, sem perder o que foi preenchido
  const step: number = (routerLocation.state as { step?: number } | null)?.step ?? 1;
  const goTo = (n: number) => navigate('/reportar', { state: { step: n } });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [photoFar, setPhotoFar] = useState<Blob | null>(null);
  const [photoNear, setPhotoNear] = useState<Blob | null>(null);
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [description, setDescription] = useState('');
  const [duplicates, setDuplicates] = useState<Report[]>([]);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // O resultado fica no historico: quem abre o relato e volta, ve o protocolo de novo
  const [result, setResult] = useState<Sent | null>(() => (routerLocation.state as { result?: Sent } | null)?.result ?? null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Prevencao de erro (Nielsen #5): avisa antes de perder um relato em andamento
  const dirty = !result && (step > 1 || !!photoFar || !!photoNear || !!location || description.trim().length > 0);
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Recarregou a pagina num passo adiantado: os dados se perderam, entao recomeca do passo 1
  useEffect(() => {
    if (step > 1 && !category && !result) navigate('/reportar', { replace: true, state: null });
  }, [step, category, result, navigate]);

  // Depois de enviado, voltar nao reabre o formulario: leva ao mapa
  const resultStep = useRef(step);
  const sending = useRef(false);
  useEffect(() => {
    if (result && step !== resultStep.current) navigate('/', { replace: true });
  }, [result, step, navigate]);

  // Leitor de tela: ao trocar de passo, o foco vai para o titulo novo (WCAG 2.4.3)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
  }, [step, duplicates.length]);

  if (result) return <Confirmation protocol={result.protocol} queued={result.queued} />;

  function back() {
    setError(null);
    if (duplicates.length) setDuplicates([]);
    else if (step === 1) {
      if (photoFar || photoNear || location || description.trim()) setConfirmLeave(true);
      else goBack();
    }
    else navigate(-1);
  }

  // RF07: avisa sobre relatos parecidos por perto, sem bloquear o envio
  async function confirmLocation() {
    if (!location || !category) return;
    setChecking(true);
    try {
      const found = await api.findNearby(location.point.lat, location.point.lng, category);
      if (found.length) {
        setDuplicates(found);
        return;
      }
    } catch {
      // offline ou erro: segue sem a verificacao
    } finally {
      setChecking(false);
    }
    goTo(4);
  }

  async function submit() {
    // A ref vale na hora: toques repetidos antes de o botao desabilitar nao criam copias
    if (!category || !location || sending.current) return;
    sending.current = true;
    setSubmitting(true);
    setError(null);
    const protocol = generateProtocol();
    try {
      const res = await submitReport({
        protocol,
        category,
        lat: location.point.lat,
        lng: location.point.lng,
        municipalityId: location.municipality.id,
        neighborhood: location.neighborhood,
        street: location.street,
        // O corte vem depois: trocar um dado curto por [oculto] pode passar do limite do banco
        description: redactPersonalData(description.trim()).slice(0, MAX_DESCRIPTION),
        photoFar,
        photoNear,
        createdAt: new Date().toISOString(),
      });
      markOwnReport(protocol);
      resultStep.current = step;
      const sent = { protocol, queued: res.status === 'queued' };
      setResult(sent);
      navigate('/reportar', { replace: true, state: { step, result: sent } });
    } catch (e) {
      setError(friendlyError(e, 'Não foi possível enviar. Tente de novo.'));
    } finally {
      setSubmitting(false);
      sending.current = false;
    }
  }

  const photos = [photoFar, photoNear].filter(Boolean).length;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-surface">
      <div className="sticky top-0 z-[500] bg-surface [@media(max-height:500px)]:static">
        <TopAppBar
          title={duplicates.length ? 'Já relataram aqui perto' : TITLES[step - 1]}
          titleRef={titleRef}
          leading={<IconButton icon="arrow_back" label="Voltar" onClick={back} />}
        >
          <div className="space-y-2 px-4 pb-3">
            <p className="type-body-large text-on-surface-variant">
              Passo {step} de {TOTAL}
            </p>
            <LinearProgress value={step} max={TOTAL} label={`Passo ${step} de ${TOTAL}`} />
          </div>
        </TopAppBar>
      </div>

      <main className="flex-1 space-y-4 px-4 pt-2 pb-6">
        {step === 1 && (
          <ul className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory(c.id);
                      goTo(2);
                    }}
                    aria-pressed={active}
                    className="state-layer flex h-full min-h-40 w-full flex-col items-start gap-3 rounded-corner-xl p-4 text-left transition-[border-radius] duration-350 ease-spatial-fast active:rounded-corner-lg"
                    style={{ background: active ? c.color : c.container, color: active ? c.onColor : c.onContainer }}
                  >
                    <span
                      className="grid size-12 place-items-center rounded-corner-lg"
                      style={{ background: active ? c.onColor : c.color, color: active ? c.color : c.onColor }}
                    >
                      <Icon name={c.icon} size={28} />
                    </span>
                    <span className="type-title-large-emphasized">{c.label}</span>
                    <span className="type-body-large opacity-90">{c.hint}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {step === 2 && (
          <>
            <p className="type-body-large text-on-surface-variant">A foto ajuda a equipe a achar o problema. Ela é opcional.</p>
            <p className="flex gap-3 rounded-corner-lg bg-secondary-container p-4 type-body-large text-on-secondary-container">
              <Icon name="visibility" />
              A foto só aparece para todos depois que a Prefeitura conferir. Evite rostos e placas: dá para borrar depois de escolher.
            </p>
            <PhotoCard title="Foto de longe" hint="Mostre a rua ou um ponto de referência." icon="map" value={photoFar} onChange={setPhotoFar} />
            <PhotoCard title="Foto de perto" hint="Mostre bem o problema." icon="photo_camera" value={photoNear} onChange={setPhotoNear} />
          </>
        )}

        {step === 3 && category && !duplicates.length && <LocationStep category={category} value={location} onChange={setLocation} />}

        {step === 3 && duplicates.length > 0 && (
          <div className="space-y-4">
            <p className="type-body-large">
              Alguém já relatou <strong>{getCategory(duplicates[0].category).label.toLowerCase()}</strong> a menos de 30 metros daqui. Se for o mesmo
              problema, apoie o relato: isso aumenta a prioridade.
            </p>
            <Card variant="outlined" className="space-y-3 p-4">
              <CategoryBadge id={duplicates[0].category} />
              <p className="font-mono type-title-medium-emphasized">{duplicates[0].protocol}</p>
              <p className="flex items-center gap-2 type-body-large text-on-surface-variant">
                <Icon name="visibility" />
                {duplicates[0].confirmations === 1 ? '1 pessoa também viu' : `${duplicates[0].confirmations} pessoas também viram`}
              </p>
              <SupportButton report={duplicates[0]} onDone={() => navigate(`/protocolo/${duplicates[0].protocol}`)} />
            </Card>
            <Button
              variant="text"
              size="m"
              fullWidth
              onClick={() => {
                setDuplicates([]);
                goTo(4);
              }}
            >
              É outro problema, continuar meu relato
            </Button>
          </div>
        )}

        {step === 4 && category && location && (
          <>
            <TextArea
              label="Conte o que está acontecendo (se quiser)"
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
              rows={4}
              maxLength={MAX_DESCRIPTION}
              placeholder="Ex.: buraco grande perto da escola, carros desviando."
              supportingText="Não escreva nome, telefone ou CPF."
              counter={{ value: description.length, max: MAX_DESCRIPTION }}
            />
            <VoiceButton onText={(t) => setDescription((d) => `${d ? `${d} ` : ''}${t}`.slice(0, MAX_DESCRIPTION))} />

            <Card className="space-y-3 p-4" aria-label="Resumo do relato" role="region">
              <h2 className="type-title-medium-emphasized">Resumo</h2>
              <CategoryBadge id={category} />
              <p className="flex items-center gap-3 type-body-large">
                <Icon name="photo_camera" className="text-on-surface-variant" />
                {photos ? (photos === 1 ? '1 foto' : `${photos} fotos`) : 'Sem fotos'}
              </p>
              <p className="flex items-center gap-3 type-body-large">
                <Icon name="location_on" className="text-on-surface-variant" />
                {placeLabel(location)} – {location.municipality.name}
              </p>
            </Card>

            {!online && (
              <p role="status" className="flex gap-3 rounded-corner-lg bg-tertiary-container p-4 type-body-large text-on-tertiary-container">
                <Icon name="wifi_off" />
                Você está sem internet. O relato será guardado no aparelho e enviado sozinho quando a conexão voltar.
              </p>
            )}
            {error && (
              <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
                <Icon name="error" />
                {error}
              </p>
            )}
          </>
        )}
      </main>

      <Dialog
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        title="Apagar este relato?"
        actions={
          <>
            <Button variant="text" onClick={() => setConfirmLeave(false)}>
              Continuar
            </Button>
            <Button variant="text" onClick={goBack}>
              Apagar
            </Button>
          </>
        }
      >
        As fotos, o local e o texto que você colocou vão ser apagados.
      </Dialog>

      {step > 1 && !duplicates.length && (
        <footer className="sticky bottom-0 z-[500] bg-surface-container px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {step === 2 && (
            <Button size="m" fullWidth trailingIcon="chevron_right" onClick={() => goTo(3)}>
              {photos ? 'Continuar' : 'Continuar sem foto'}
            </Button>
          )}
          {step === 3 && (
            <Button size="m" fullWidth icon="check" disabled={!location || checking} onClick={() => void confirmLocation()}>
              {checking ? 'Verificando…' : 'Sim, o local está certo'}
            </Button>
          )}
          {step === 4 && (
            <Button size="m" fullWidth icon={online ? 'check' : 'download_done'} disabled={submitting} onClick={() => void submit()}>
              {submitting ? 'Enviando…' : online ? 'Enviar relato' : 'Guardar e enviar depois'}
            </Button>
          )}
        </footer>
      )}
    </div>
  );
}
