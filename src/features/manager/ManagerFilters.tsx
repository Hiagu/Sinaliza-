import { FilterChip } from '../../components/m3/Chip';
import { SelectField } from '../../components/m3/TextField';
import { CATEGORIES } from '../../lib/categories';
import type { ManagerFilter } from '../../lib/managerFilters';
import { getMunicipality, MUNICIPALITIES } from '../../lib/municipalities';

/** Filtros avancados do gestor (RF11). `showStatus=false` nas abas que ja mostram todas as situacoes. */
export function ManagerFilters({
  value,
  onChange,
  showStatus = true,
}: {
  value: ManagerFilter;
  onChange: (f: ManagerFilter) => void;
  showStatus?: boolean;
}) {
  const set = <K extends keyof ManagerFilter>(k: K, v: ManagerFilter[K]) => onChange({ ...value, [k]: v });
  const neighborhoods = value.municipalityId === 'todos' ? [] : (getMunicipality(value.municipalityId)?.neighborhoods ?? []);

  return (
    <div role="group" aria-label="Filtros do painel" className="space-y-3">
      <div className={`grid grid-cols-2 gap-3 ${showStatus ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
        <SelectField
          label="Município"
          value={value.municipalityId}
          onChange={(e) => onChange({ ...value, municipalityId: e.target.value, neighborhood: 'todos' })}
        >
          <option value="todos">Todos os municípios</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Bairro" value={value.neighborhood} disabled={!neighborhoods.length} onChange={(e) => set('neighborhood', e.target.value)}>
          <option value="todos">Todos os bairros</option>
          {neighborhoods.map((n) => (
            <option key={n.name} value={n.name}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Categoria" value={value.category} onChange={(e) => set('category', e.target.value as ManagerFilter['category'])}>
          <option value="todas">Todas as categorias</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </SelectField>
        {showStatus && (
          <SelectField label="Situação" value={value.status} onChange={(e) => set('status', e.target.value as ManagerFilter['status'])}>
            <option value="abertos">Abertos</option>
            <option value="recebido">Recebido</option>
            <option value="em_analise">Em andamento</option>
            <option value="resolvido">Resolvido</option>
            <option value="todos">Todas as situações</option>
          </SelectField>
        )}
        <SelectField label="Período" value={value.periodDays} onChange={(e) => set('periodDays', Number(e.target.value))}>
          <option value={0}>Todo o período</option>
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={90}>Últimos 90 dias</option>
        </SelectField>
      </div>
      <div className="flex flex-wrap gap-2 py-2">
        <FilterChip icon="pest_control" selected={value.category === 'dengue'} onClick={() => set('category', value.category === 'dengue' ? 'todas' : 'dengue')}>
          Só dengue
        </FilterChip>
        <FilterChip
          icon="warning"
          selected={value.onlyContested}
          onClick={() => onChange({ ...value, onlyContested: !value.onlyContested, status: !value.onlyContested ? 'resolvido' : 'abertos' })}
        >
          Só contestados
        </FilterChip>
      </div>
    </div>
  );
}
