import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button, buttonClasses } from '../../components/m3/Button';
import { ConnectedButtonGroup } from '../../components/m3/ButtonGroup';
import { BottomSheet } from '../../components/m3/BottomSheet';
import { LoadingIndicator } from '../../components/m3/Progress';
import type { IconName } from '../../lib/icons';
import { api, type ManagerSession } from '../../lib/api';
import { useDebounced, useManualRefresh, useReports } from '../../lib/hooks';
import { applyManagerFilter, DEFAULT_FILTER, type ManagerFilter } from '../../lib/managerFilters';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { needsReview } from '../../lib/moderation';
import { sortByPriority } from '../../lib/score';
import { getCategory } from '../../lib/categories';
import { placeLabel } from '../../lib/place';
import { Card } from '../../components/m3/Card';
import type { Report } from '../../types';
import { ChartsPanel } from './ChartsPanel';
import { ManagerFilters } from './ManagerFilters';
import { DemoExamples } from './DemoExamples';
import { PhotoReview } from './PhotoReview';
import { UrgencyBoard } from './UrgencyBoard';
import { HEAT_LEGEND_CSS, ManagerMap, type MapMode } from './ManagerMap';
import { PlacesPanel } from './PlacesPanel';
import { ReportRecord } from './ReportRecord';
import { ReportTable } from './ReportTable';
import { ResolveDialog } from './ResolveDialog';
import { friendlyError } from '../../lib/errors';

type Section = 'hoje' | 'fotos' | 'mapa' | 'resumo';

const SECTIONS: { value: Section; label: string; icon: IconName }[] = [
  { value: 'hoje', label: 'Hoje', icon: 'inbox' },
  { value: 'fotos', label: 'Fotos', icon: 'image' },
  { value: 'mapa', label: 'Mapa', icon: 'map' },
  { value: 'resumo', label: 'Resumo', icon: 'bar_chart' },
];

/** Painel do gestor: fila do dia por urgencia, analise de fotos, mapa e resumo (RF11–RF13). */
export function ManagerDashboard({ session }: { session: ManagerSession }) {
  const { reports, loading, error, refresh } = useReports();
  const [refreshing, runRefresh] = useManualRefresh(refresh);
  const [filter, setFilter] = useState<ManagerFilter>(DEFAULT_FILTER);
  const [mode, setMode] = useState<MapMode>('calor');
  const [section, setSection] = useState<Section>('hoje');
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolving, setResolving] = useState<Report | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const debFilter = useDebounced(filter, 300);

  const filtered = useMemo(() => sortByPriority(applyManagerFilter(reports, debFilter)), [reports, debFilter]);
  // Pelo id: a ficha aberta se atualiza junto com a lista
  const selected = reports.find((r) => r.id === selectedId) ?? null;
  const open = (r: Report) => setSelectedId(r.id);
  // Graficos e bairros consideram todas as situacoes
  // Objeto vem dos dados fixos do municipio, entao a referencia e estavel entre renders
  const area = MUNICIPALITIES[0].neighborhoods.find((n) => n.name === filter.neighborhood) ?? null;
  const allStatuses = useMemo(() => applyManagerFilter(reports, { ...debFilter, status: 'todos', onlyContested: false }), [reports, debFilter]);
  const toReview = useMemo(() => reports.filter(needsReview), [reports]);
  const urgentFirst = useMemo(() => sortByPriority(applyManagerFilter(reports, { ...debFilter, status: 'todos', onlyContested: false })), [reports, debFilter]);

  async function setStatus(r: Report, status: 'em_analise' | 'recebido') {
    setActionError(null);
    try {
      await api.updateStatus(r.id, status, null, status === 'recebido' ? 'Reaberto após contestação' : undefined);
      await refresh();
    } catch (e) {
      setActionError(friendlyError(e, 'Não foi possível mudar a situação. Tente de novo.'));
    }
  }

  async function clearText(r: Report) {
    setActionError(null);
    try {
      await api.clearDescription(r.id);
      await refresh();
    } catch (e) {
      setActionError(friendlyError(e, 'Não foi possível apagar o texto. Tente de novo.'));
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface-container">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-surface-container px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="flex h-14 items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-9" />
          <h1 className="type-title-large-emphasized">Sinaliza · Gestão</h1>
          {api.mode === 'demo' && (
            <span className="inline-flex h-8 items-center rounded-corner-sm bg-secondary-container px-3 type-title-medium text-on-secondary-container">Demonstração</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden type-body-large text-on-surface-variant sm:inline">{session.email}</span>
          <button type="button" onClick={runRefresh} disabled={refreshing} className={buttonClasses({ variant: 'tonal' })}>
            <Icon name="refresh" size={20} className={refreshing ? 'snz-spin' : ''} />
            <span>{refreshing ? 'Atualizando…' : 'Atualizar'}</span>
          </button>
          <Button variant="text" icon="logout" onClick={() => void api.signOut()}>
            Sair
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-4 pb-4 lg:flex-row">
        <nav aria-label="Seções do painel" className="grid shrink-0 grid-cols-4 gap-1 lg:flex lg:w-52 lg:flex-col">
          {SECTIONS.map((x) => (
            <button
              key={x.value}
              type="button"
              onClick={() => setSection(x.value)}
              aria-current={section === x.value ? 'page' : undefined}
              className={`state-layer relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-corner-lg px-2 type-title-medium lg:flex-row lg:justify-start lg:gap-3 lg:px-4 ${
                section === x.value ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant'
              }`}
            >
              <Icon name={x.icon} />
              {x.label}
              {x.value === 'fotos' && toReview.length > 0 && (
                <span className="rounded-full bg-error px-2 type-label-large text-on-error max-lg:absolute max-lg:top-1 max-lg:right-2">{toReview.length}</span>
              )}
            </button>
          ))}
        </nav>

        <main className="min-w-0 flex-1 space-y-3">
          {section !== 'fotos' && (
            <div className="rounded-corner-xl bg-surface p-4">
              <ManagerFilters value={filter} onChange={setFilter} showStatus={section === 'hoje' && showAll} />
            </div>
          )}

          {(error || actionError) && (
            <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
              <Icon name="error" />
              {error ?? actionError}
            </p>
          )}
          {loading && <LoadingIndicator label="Carregando…" />}

          {section === 'hoje' && (
            <>
              {showAll ? <ReportTable reports={filtered} onOpen={open} /> : <UrgencyBoard reports={urgentFirst} onOpen={open} />}
              <Button variant="outlined" size="m" icon={showAll ? 'arrow_back' : 'search'} onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Voltar para a fila do dia' : 'Ver todos os relatos'}
              </Button>
              {api.mode === 'demo' && <DemoExamples reports={reports} onChange={() => void refresh()} />}
              <details className="rounded-corner-lg bg-surface p-4 type-body-large">
                <summary className="min-h-12 cursor-pointer type-title-medium">Como a urgência é calculada</summary>
                <ul className="mt-2 space-y-1">
                  <li><strong>Resolver agora:</strong> 10 pessoas ou mais, mais de 30 dias esperando ou conserto contestado.</li>
                  <li><strong>Nesta semana:</strong> 3 pessoas ou mais, ou mais de 7 dias.</li>
                  <li><strong>Pode esperar:</strong> os demais.</li>
                  <li>Foco de dengue ou bairro que relata pouco sobem um nível.</li>
                </ul>
              </details>
            </>
          )}
          {section === 'fotos' && (
            <section className="space-y-3" aria-label="Fotos para analisar">
              {!toReview.length && <p className="rounded-corner-xl bg-surface p-6 type-body-large">Nenhuma foto esperando análise.</p>}
              <ul className="grid gap-3 xl:grid-cols-2">
                {toReview.map((r) => (
                  <li key={r.id}>
                    <Card variant="outlined" className="space-y-3 bg-surface p-4">
                      <button type="button" onClick={() => open(r)} className="min-h-12 text-left type-title-medium-emphasized">
                        {getCategory(r.category).label} · {placeLabel(r)}
                      </button>
                      <PhotoReview report={r} onDone={() => void refresh()} />
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {section === 'mapa' && (
            <section className="flex h-[clamp(360px,60dvh,760px)] flex-col overflow-hidden rounded-corner-xl bg-surface" aria-label="Mapa">
                <div className="max-w-md p-3">
                  <ConnectedButtonGroup<MapMode>
                    label="Modo do mapa"
                    value={mode}
                    onChange={setMode}
                    options={[
                      { value: 'calor', label: 'Mapa de calor', icon: 'thermostat' },
                      { value: 'prioridade', label: 'Urgência', icon: 'layers' },
                    ]}
                  />
                </div>
                <div className="relative flex-1">
                  <ManagerMap reports={filtered} mode={mode} area={area} onSelect={open} />
                </div>
                {mode === 'calor' && (
                  <div className="flex items-center gap-3 px-4 py-3 type-body-large text-on-surface-variant">
                    <span>Menos</span>
                    <span className="h-2 w-32 rounded-full" style={{ background: HEAT_LEGEND_CSS }} aria-hidden="true" />
                    <span>Mais confirmações</span>
                  </div>
                )}
              </section>
          )}
          {section === 'resumo' && <ChartsPanel reports={allStatuses} />}
          {section === 'resumo' && (
            <PlacesPanel
              reports={allStatuses}
              onShowNeighborhood={(name) => {
                setFilter({ ...filter, neighborhood: name });
                setSection('mapa');
              }}
            />
          )}
        </main>
      </div>

      <BottomSheet open={!!selected} onClose={() => setSelectedId(null)} title="Ficha do relato">
        {selected && (
          <ReportRecord
            report={selected}
            onAnalyze={(r) => void setStatus(r, 'em_analise')}
            onResolve={setResolving}
            onReopen={(r) => void setStatus(r, 'recebido')}
            onClearText={(r) => void clearText(r)}
            onReviewed={() => void refresh()}
          />
        )}
      </BottomSheet>

      <ResolveDialog
        report={resolving}
        onClose={() => setResolving(null)}
        onDone={() => {
          setResolving(null);
          void refresh();
        }}
      />
    </div>
  );
}
