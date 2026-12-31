import { CATEGORIES } from '../../lib/categories';
import type { ManagerFilter } from '../../lib/managerFilters';
import { getMunicipality, MUNICIPALITIES } from '../../lib/municipalities';

const selectClass = 'min-h-12 rounded-2xl border border-outline/50 bg-surface px-3 text-base';

/** Filtros avancados do gestor (RF11). */
export function ManagerFilters({ value, onChange }: { value: ManagerFilter; onChange: (f: ManagerFilter) => void }) {
  const set = <K extends keyof ManagerFilter>(k: K, v: ManagerFilter[K]) => onChange({ ...value, [k]: v });
  const neighborhoods = value.municipalityId === 'todos' ? [] : (getMunicipality(value.municipalityId)?.neighborhoods ?? []);

  return (
    <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtros do painel">
      <label className="flex flex-col text-sm font-medium">
        Município
        <select
          className={selectClass}
          value={value.municipalityId}
          onChange={(e) => onChange({ ...value, municipalityId: e.target.value, neighborhood: 'todos' })}
        >
          <option value="todos">Todos</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium">
        Bairro
        <select className={selectClass} value={value.neighborhood} disabled={!neighborhoods.length} onChange={(e) => set('neighborhood', e.target.value)}>
          <option value="todos">Todos</option>
          {neighborhoods.map((n) => (
            <option key={n.name} value={n.name}>{n.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium">
        Categoria
        <select className={selectClass} value={value.category} onChange={(e) => set('category', e.target.value as ManagerFilter['category'])}>
          <option value="todas">Todas</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium">
        Situação
        <select className={selectClass} value={value.status} onChange={(e) => set('status', e.target.value as ManagerFilter['status'])}>
          <option value="abertos">Abertos</option>
          <option value="recebido">Recebido</option>
          <option value="em_analise">Em análise</option>
          <option value="resolvido">Resolvido</option>
          <option value="todos">Todos</option>
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium">
        Período
        <select className={selectClass} value={value.periodDays} onChange={(e) => set('periodDays', Number(e.target.value))}>
          <option value={0}>Tudo</option>
          <option value={7}>7 dias</option>
          <option value={30}>30 dias</option>
          <option value={90}>90 dias</option>
        </select>
      </label>
      <button
        type="button"
        aria-pressed={value.category === 'dengue'}
        onClick={() => set('category', value.category === 'dengue' ? 'todas' : 'dengue')}
        className={`min-h-12 rounded-full border-2 px-4 font-medium ${value.category === 'dengue' ? 'border-transparent bg-[#7d2ea8] text-white' : 'border-outline/40'}`}
      >
        🦟 Só dengue
      </button>
      <button
        type="button"
        aria-pressed={value.onlyContested}
        onClick={() => onChange({ ...value, onlyContested: !value.onlyContested, status: !value.onlyContested ? 'resolvido' : 'abertos' })}
        className={`min-h-12 rounded-full border-2 px-4 font-medium ${value.onlyContested ? 'border-transparent bg-warning text-white' : 'border-outline/40'}`}
      >
        ⚠️ Só contestados
      </button>
    </div>
  );
}
