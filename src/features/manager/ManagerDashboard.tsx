import { useMemo, useState } from 'react';
import { Chip, Spinner } from '../../components/ui';
import { api, type ManagerSession } from '../../lib/api';
import { useDebounced, useReports } from '../../lib/hooks';
import { applyManagerFilter, criticalAreas, DEFAULT_FILTER, type ManagerFilter } from '../../lib/managerFilters';
import { getMunicipality } from '../../lib/municipalities';
import { isContested, sortByPriority } from '../../lib/score';
import type { Report } from '../../types';
import { ManagerFilters } from './ManagerFilters';
import { ManagerMap, type MapMode } from './ManagerMap';
import { PriorityQueue } from './PriorityQueue';
import { ResolveDialog } from './ResolveDialog';

/** Painel analitico do gestor: mapa de calor como tela principal (RF11–RF13). */
export function ManagerDashboard({ session }: { session: ManagerSession }) {
  const { reports, loading, error, refresh } = useReports();
  const [filter, setFilter] = useState<ManagerFilter>(DEFAULT_FILTER);
  const [mode, setMode] = useState<MapMode>('calor');
  const [selected, setSelected] = useState<Report | null>(null);
  const [resolving, setResolving] = useState<Report | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const debFilter = useDebounced(filter, 300);

  const filtered = useMemo(() => sortByPriority(applyManagerFilter(reports, debFilter)), [reports, debFilter]);
  const areas = useMemo(() => criticalAreas(filtered), [filtered]);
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
      setActionError(e instanceof Error ? e.message : 'Não foi possível alterar o status');
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface-dim">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-surface px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="size-8" />
          <h1 className="text-xl font-bold">Sinaliza · Gestão</h1>
          {api.mode === 'demo' && <span className="rounded-full bg-[#fff4e0] px-2 py-0.5 text-sm font-semibold text-warning">Demonstração</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted sm:inline">{session.email}</span>
          <button type="button" onClick={() => void api.signOut()} className="min-h-12 rounded-full px-4 font-medium text-primary hover:bg-primary-container">
            Sair
          </button>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-2 px-4 pt-3 sm:grid-cols-4" aria-label="Resumo">
        {[
          ['📥 Recebidos', stats.recebido],
          ['🔎 Em análise', stats.em_analise],
          ['✅ Resolvidos', stats.resolvido],
          ['⚠️ Contestados', stats.contestado],
        ].map(([label, n]) => (
          <div key={label} className="rounded-2xl bg-surface p-3">
            <p className="text-sm text-muted">{label}</p>
            <p className="text-2xl font-bold">{n}</p>
          </div>
        ))}
      </section>

      <div className="px-4 py-3">
        <ManagerFilters value={filter} onChange={setFilter} />
      </div>

      {(error || actionError) && (
        <p role="alert" className="mx-4 mb-3 rounded-2xl bg-danger/10 p-3 font-medium text-danger">{error ?? actionError}</p>
      )}

      <div className="grid flex-1 gap-3 px-4 pb-4 lg:grid-cols-[1fr_440px]">
        <section className="relative flex min-h-[55vh] flex-col overflow-hidden rounded-3xl bg-surface" aria-label="Mapa">
          <div className="flex gap-2 p-3" role="group" aria-label="Modo do mapa">
            <Chip selected={mode === 'calor'} onClick={() => setMode('calor')}>🌡️ Mapa de calor</Chip>
            <Chip selected={mode === 'prioridade'} onClick={() => setMode('prioridade')}>📍 Pinos por prioridade</Chip>
          </div>
          <div className="relative flex-1">
            <ManagerMap reports={filtered} mode={mode} focus={selected} onSelect={setSelected} />
            {loading && <div className="absolute inset-x-0 top-2 z-[400] mx-auto w-fit rounded-full bg-surface shadow"><Spinner /></div>}
          </div>
          {mode === 'calor' && (
            <p className="px-3 py-2 text-sm text-muted">Intensidade ponderada pelas confirmações “Também vi isso”. Azul = pouco, vermelho = muito.</p>
          )}
        </section>

        <aside className="space-y-4 lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto">
          {areas.length > 0 && (
            <section className="rounded-3xl bg-surface p-4" aria-labelledby="areas">
              <h2 id="areas" className="mb-2 font-bold">Áreas críticas</h2>
              <ol className="space-y-1">
                {areas.map((a) => (
                  <li key={`${a.municipalityId}-${a.neighborhood}`}>
                    <button
                      type="button"
                      className="flex min-h-12 w-full items-center justify-between rounded-2xl px-3 text-left hover:bg-surface-dim"
                      onClick={() => setFilter({ ...filter, municipalityId: a.municipalityId, neighborhood: a.neighborhood })}
                    >
                      <span>
                        <strong>{a.neighborhood}</strong>{' '}
                        <span className="text-sm text-muted">{getMunicipality(a.municipalityId)?.name}</span>
                      </span>
                      <span className="text-sm">{a.open} abertos · score {a.score}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="rounded-3xl bg-surface p-4" aria-labelledby="fila">
            <h2 id="fila" className="mb-3 font-bold">Fila de prioridade ({filtered.length})</h2>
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
