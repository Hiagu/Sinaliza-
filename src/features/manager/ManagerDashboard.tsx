import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button, buttonClasses } from '../../components/m3/Button';
import { ConnectedButtonGroup } from '../../components/m3/ButtonGroup';
import { Card } from '../../components/m3/Card';
import { LoadingIndicator } from '../../components/m3/Progress';
import { Tabs } from '../../components/m3/Tabs';
import type { IconName } from '../../lib/icons';
import { api, type ManagerSession } from '../../lib/api';
import { useDebounced, useManualRefresh, useReports } from '../../lib/hooks';
import { applyManagerFilter, criticalAreas, DEFAULT_FILTER, type ManagerFilter } from '../../lib/managerFilters';
import { getMunicipality, MUNICIPALITIES } from '../../lib/municipalities';
import { isContested, sortByPriority } from '../../lib/score';
import type { Report } from '../../types';
import { ChartsPanel } from './ChartsPanel';
import { HistoryPanel } from './HistoryPanel';
import { ManagerFilters } from './ManagerFilters';
import { HEAT_LEGEND_CSS, ManagerMap, type MapMode } from './ManagerMap';
import { PlacesPanel } from './PlacesPanel';
import { PriorityQueue } from './PriorityQueue';
import { ResolveDialog } from './ResolveDialog';
import { friendlyError } from '../../lib/errors';

type Tab = 'mapa' | 'graficos' | 'lugares' | 'historico';

/** Painel analitico do gestor: mapa e fila, graficos, bairros e ruas, historico (RF11–RF13). */
export function ManagerDashboard({ session }: { session: ManagerSession }) {
  const { reports, loading, error, refresh } = useReports();
  const [refreshing, runRefresh] = useManualRefresh(refresh);
  const [filter, setFilter] = useState<ManagerFilter>(DEFAULT_FILTER);
  const [mode, setMode] = useState<MapMode>('calor');
  const [tab, setTab] = useState<Tab>('mapa');
  const [selected, setSelected] = useState<Report | null>(null);
  const [resolving, setResolving] = useState<Report | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const debFilter = useDebounced(filter, 300);

  const filtered = useMemo(() => sortByPriority(applyManagerFilter(reports, debFilter)), [reports, debFilter]);
  const areas = useMemo(() => criticalAreas(filtered), [filtered]);
  // Graficos, bairros e historico consideram todas as situacoes (o filtro de situacao fica so no mapa)
  // Objeto vem dos dados fixos do municipio, entao a referencia e estavel entre renders
  const area =
    filter.neighborhood === 'todos' ? null : (getMunicipality(filter.municipalityId)?.neighborhoods.find((n) => n.name === filter.neighborhood) ?? null);
  const allStatuses = useMemo(() => applyManagerFilter(reports, { ...debFilter, status: 'todos' }), [reports, debFilter]);
  const stats = useMemo(
    () => ({
      recebido: reports.filter((r) => r.status === 'recebido').length,
      em_analise: reports.filter((r) => r.status === 'em_analise').length,
      resolvido: reports.filter((r) => r.status === 'resolvido').length,
      contestado: reports.filter((r) => r.status === 'resolvido' && isContested(r)).length,
    }),
    [reports],
  );

  async function setStatus(r: Report, status: 'em_analise' | 'recebido') {
    setActionError(null);
    try {
      await api.updateStatus(r.id, status, null, status === 'recebido' ? 'Reaberto após contestação' : undefined);
      await refresh();
    } catch (e) {
      setActionError(friendlyError(e, 'Não foi possível mudar a situação. Tente de novo.'));
    }
  }

  // Mesmas cores dos rotulos de situacao (consistencia — Nielsen #4)
  const summary: { label: string; value: number; icon: IconName; bg: string; fg: string }[] = [
    { label: 'Recebidos', value: stats.recebido, icon: 'inbox', bg: 'var(--md-sys-color-surface-container-highest)', fg: 'var(--md-sys-color-on-surface)' },
    { label: 'Em andamento', value: stats.em_analise, icon: 'manage_search', bg: 'var(--md-cat-iluminacao-container)', fg: 'var(--md-cat-iluminacao-on-container)' },
    { label: 'Resolvidos', value: stats.resolvido, icon: 'task_alt', bg: 'var(--md-cat-lixo-container)', fg: 'var(--md-cat-lixo-on-container)' },
    { label: 'Contestados', value: stats.contestado, icon: 'warning', bg: 'var(--md-sys-color-error-container)', fg: 'var(--md-sys-color-on-error-container)' },
  ];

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

      <section className="grid grid-cols-2 gap-3 px-4 pt-2 sm:grid-cols-4" aria-label="Resumo">
        {summary.map((s) => (
          <div key={s.label} className="flex min-w-0 items-center gap-3 rounded-corner-lg p-4 max-[399px]:flex-col max-[399px]:items-start max-[399px]:gap-1" style={{ background: s.bg, color: s.fg }}>
            <Icon name={s.icon} size={28} />
            <div>
              <p className="type-headline-medium-emphasized leading-none">{s.value}</p>
              <p className="type-body-large">{s.label}</p>
            </div>
          </div>
        ))}
      </section>

      <Card variant="filled" className="mx-4 mt-3 bg-surface p-4">
        <ManagerFilters value={filter} onChange={setFilter} showStatus={tab === 'mapa'} />
      </Card>

      {(error || actionError) && (
        <p role="alert" className="mx-4 mt-3 flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
          <Icon name="error" />
          {error ?? actionError}
        </p>
      )}

      <div className="flex-1 px-4 pt-3 pb-4">
        <Tabs<Tab>
          label="Seções do painel"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'mapa', label: 'Mapa e fila', shortLabel: 'Mapa', icon: 'map' },
            { value: 'graficos', label: 'Gráficos', icon: 'bar_chart' },
            { value: 'lugares', label: 'Bairros', icon: 'location_city' },
            { value: 'historico', label: 'Histórico', icon: 'history' },
          ]}
        >
          <div className="pt-3">
            {tab === 'mapa' && (
          <div className="grid gap-3 lg:grid-cols-[1fr_460px]">
        <section
          className="relative flex h-[clamp(320px,50dvh,560px)] flex-col overflow-hidden rounded-corner-xl bg-surface lg:h-[clamp(440px,calc(100dvh-16rem),760px)]"
          aria-label="Mapa"
        >
          <div className="max-w-md p-3">
            <ConnectedButtonGroup<MapMode>
              label="Modo do mapa"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'calor', label: 'Mapa de calor', icon: 'thermostat' },
                { value: 'prioridade', label: 'Prioridade', icon: 'layers' },
              ]}
            />
          </div>
          <div className="relative flex-1">
            <ManagerMap reports={filtered} mode={mode} focus={selected} area={area} onSelect={setSelected} />
            {loading && (
              <div className="absolute top-3 left-3 z-[400] rounded-full bg-surface-container-high pr-4 shadow-elevation-2">
                <LoadingIndicator inline label="Carregando…" />
              </div>
            )}
          </div>
          {mode === 'calor' && (
            <div className="flex items-center gap-3 px-4 py-3 type-body-large text-on-surface-variant">
              <span>Menos</span>
              <span className="h-2 w-32 rounded-full" style={{ background: HEAT_LEGEND_CSS }} aria-hidden="true" />
              <span>Mais confirmações</span>
            </div>
          )}
        </section>

        <aside className="space-y-3 lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto">
          {areas.length > 0 && (
            <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="areas">
              <h2 id="areas" className="mb-2 flex items-center gap-2 type-title-large-emphasized">
                <Icon name="local_fire_department" className="text-error" />
                Áreas críticas
              </h2>
              <ol>
                {areas.map((a) => (
                  <li key={`${a.municipalityId}-${a.neighborhood}`}>
                    <button
                      type="button"
                      className="state-layer flex min-h-14 w-full items-center justify-between gap-3 rounded-corner-md px-3 text-left"
                      onClick={() => setFilter({ ...filter, municipalityId: a.municipalityId, neighborhood: a.neighborhood })}
                    >
                      <span>
                        <span className="block type-title-medium-emphasized">{a.neighborhood}</span>
                        <span className="type-body-large text-on-surface-variant">{getMunicipality(a.municipalityId)?.name}</span>
                      </span>
                      <span className="text-right type-body-large">
                        {a.open} abertos
                        <span className="block text-on-surface-variant">score {a.score}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="fila">
            <h2 id="fila" className="mb-3 type-title-large-emphasized">
              Fila de prioridade ({filtered.length})
            </h2>
            <PriorityQueue
              reports={filtered}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
              onAnalyze={(r) => void setStatus(r, 'em_analise')}
              onResolve={setResolving}
              onReopen={(r) => void setStatus(r, 'recebido')}
            />
          </section>
        </aside>
      </div>
            )}
            {tab === 'graficos' && <ChartsPanel reports={allStatuses} />}
            {tab === 'lugares' && (
              <PlacesPanel
                reports={allStatuses}
                onShowNeighborhood={(name) => {
                  setFilter({ ...filter, municipalityId: MUNICIPALITIES[0].id, neighborhood: name });
                  setTab('mapa');
                }}
              />
            )}
            {tab === 'historico' && <HistoryPanel reports={allStatuses} />}
          </div>
        </Tabs>
      </div>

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
