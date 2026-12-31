import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, CategoryBadge, ProgressBar } from '../../components/ui';
import { api } from '../../lib/api';
import { CATEGORIES, getCategory } from '../../lib/categories';
import { useOnline } from '../../lib/hooks';
import { submitReport } from '../../lib/outbox';
import { generateProtocol } from '../../lib/protocol';
import type { CategoryId, Report } from '../../types';
import { Confirmation } from './Confirmation';
import { LocationStep, type LocationValue } from './LocationStep';
import { PhotoCard } from './PhotoCard';
import { SupportButton } from './SupportButton';
import { VoiceButton } from './VoiceButton';

const TOTAL = 4;
const TITLES = ['Qual é o problema?', 'Tire ou escolha fotos', 'Onde fica?', 'Quer contar mais?'];
const MAX_DESCRIPTION = 500;

/** Registro guiado: 1 passo por tela, barra de progresso e acoes na zona do polegar (RF01). */
export default function ReportWizard() {
  const navigate = useNavigate();
  const online = useOnline();
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [photoFar, setPhotoFar] = useState<Blob | null>(null);
  const [photoNear, setPhotoNear] = useState<Blob | null>(null);
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [description, setDescription] = useState('');
  const [duplicates, setDuplicates] = useState<Report[]>([]);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ protocol: string; queued: boolean } | null>(null);

  if (result) return <Confirmation protocol={result.protocol} queued={result.queued} />;

  function back() {
    setError(null);
    if (duplicates.length) setDuplicates([]);
    else if (step === 1) navigate('/');
    else setStep(step - 1);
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
    setStep(4);
  }

  async function submit() {
    if (!category || !location) return;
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
        description: description.trim().slice(0, MAX_DESCRIPTION),
        photoFar,
        photoNear,
        createdAt: new Date().toISOString(),
      });
      setResult({ protocol, queued: res.status === 'queued' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível enviar. Tente de novo.');
    } finally {
      setSubmitting(false);
    }
  }

  const photos = [photoFar, photoNear].filter(Boolean).length;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-[500] space-y-3 bg-surface px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={back} className="grid size-12 place-items-center rounded-full text-2xl hover:bg-surface-dim" aria-label="Voltar">
            ←
          </button>
          <h1 className="text-xl font-bold">{duplicates.length ? 'Já relataram aqui perto' : TITLES[step - 1]}</h1>
        </div>
        <ProgressBar step={step} total={TOTAL} />
      </header>

      <main className="flex-1 space-y-4 px-4 pb-4">
        {step === 1 && (
          <div className="grid grid-cols-2 gap-3" role="list">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="listitem"
                onClick={() => {
                  setCategory(c.id);
                  setStep(2);
                }}
                aria-pressed={category === c.id}
                className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl border-4 p-3 text-center transition hover:brightness-95"
                style={{ borderColor: c.color, background: category === c.id ? c.color : `${c.color}14`, color: category === c.id ? '#fff' : c.color }}
              >
                <span className="text-4xl" aria-hidden="true">{c.icon}</span>
                <span className="text-lg font-bold leading-tight">{c.label}</span>
                <span className={`text-sm ${category === c.id ? 'text-white' : 'text-muted'}`}>{c.hint}</span>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <>
            <p className="text-muted">Relatos com foto são resolvidos mais rápido. Fotos são opcionais.</p>
            <PhotoCard title="Foto de longe" hint="Mostre a rua ou um ponto de referência." emoji="🏙️" value={photoFar} onChange={setPhotoFar} />
            <PhotoCard title="Foto de perto" hint="Mostre bem o problema." emoji="🔍" value={photoNear} onChange={setPhotoNear} />
          </>
        )}

        {step === 3 && category && !duplicates.length && <LocationStep category={category} value={location} onChange={setLocation} />}

        {step === 3 && duplicates.length > 0 && (
          <div className="space-y-4">
            <p>
              Alguém já relatou <strong>{getCategory(duplicates[0].category).label.toLowerCase()}</strong> a menos de 30 metros daqui. Se for o
              mesmo problema, apoie o relato: isso aumenta a prioridade.
            </p>
            <div className="space-y-3 rounded-3xl border border-outline/30 p-4">
              <CategoryBadge id={duplicates[0].category} size="sm" />
              <p className="font-mono font-semibold">{duplicates[0].protocol}</p>
              <p className="text-muted">👀 {duplicates[0].confirmations} pessoa(s) também viram</p>
              <SupportButton report={duplicates[0]} onDone={() => navigate(`/protocolo/${duplicates[0].protocol}`)} />
            </div>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setDuplicates([]);
                setStep(4);
              }}
            >
              É outro problema — continuar meu relato
            </Button>
          </div>
        )}

        {step === 4 && category && location && (
          <>
            <label htmlFor="descricao" className="block font-medium">
              Descrição (opcional)
            </label>
            <textarea
              id="descricao"
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
              rows={4}
              maxLength={MAX_DESCRIPTION}
              placeholder="Ex.: buraco grande perto da escola, carros desviando."
              className="w-full rounded-3xl border border-outline/50 p-4 text-base"
              aria-describedby="descricao-ajuda"
            />
            <p id="descricao-ajuda" className="text-sm text-muted">
              Não escreva nome, telefone ou CPF. {description.length}/{MAX_DESCRIPTION}
            </p>
            <VoiceButton onText={(t) => setDescription((d) => `${d ? `${d} ` : ''}${t}`.slice(0, MAX_DESCRIPTION))} />

            <section className="space-y-2 rounded-3xl bg-surface-dim p-4" aria-label="Resumo do relato">
              <h2 className="font-bold">Resumo</h2>
              <CategoryBadge id={category} size="sm" />
              <p>📷 {photos ? `${photos} foto(s)` : 'Sem fotos'}</p>
              <p>
                📍 {location.neighborhood ? `${location.neighborhood}, ` : ''}
                {location.municipality.name}
              </p>
            </section>

            {!online && (
              <p role="status" className="rounded-2xl bg-[#fff4e0] p-3 font-medium text-warning">
                📶 Você está sem internet. O relato será guardado no aparelho e enviado sozinho quando a conexão voltar.
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-danger/10 p-3 font-medium text-danger">
                {error}
              </p>
            )}
          </>
        )}
      </main>

      {step > 1 && !duplicates.length && (
        <footer className="sticky bottom-0 bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-2px_8px_rgb(0_0_0/0.08)]">
          {step === 2 && (
            <Button className="w-full" onClick={() => setStep(3)}>
              {photos ? 'Continuar' : 'Continuar sem foto'}
            </Button>
          )}
          {step === 3 && (
            <Button className="w-full" disabled={!location || checking} onClick={() => void confirmLocation()}>
              {checking ? 'Verificando…' : 'Sim, o local está certo'}
            </Button>
          )}
          {step === 4 && (
            <Button className="w-full" disabled={submitting} onClick={() => void submit()}>
              {submitting ? 'Enviando…' : online ? 'Enviar relato' : 'Guardar e enviar depois'}
            </Button>
          )}
        </footer>
      )}
    </div>
  );
}
