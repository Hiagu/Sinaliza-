import { SelectField } from '../../components/m3/TextField';
import { CATEGORIES } from '../../lib/categories';
import type { ManagerFilter } from '../../lib/managerFilters';
import { MUNICIPALITIES } from '../../lib/municipalities';

/** Filtros do gestor (RF11). `showStatus=false` deixa so bairro e tipo. */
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
  const { neighborhoods } = MUNICIPALITIES[0];

  return (
    <div role="group" aria-label="Filtros do painel" className="space-y-3">
      <div className={`grid grid-cols-2 gap-3 ${showStatus ? 'max-[399px]:grid-cols-1 md:grid-cols-4' : ''}`}>
        <SelectField label="Bairro" value={value.neighborhood} onChange={(e) => set('neighborhood', e.target.value)}>
          <option value="todos">Todos</option>
          {neighborhoods.map((n) => (
            <option key={n.name} value={n.name}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Tipo de problema" value={value.category} onChange={(e) => set('category', e.target.value as ManagerFilter['category'])}>
          <option value="todas">Todos</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </SelectField>
        {showStatus && (
          <SelectField
            label="Situação"
            value={value.onlyContested ? 'contestados' : value.status}
            onChange={(e) => {
              const v = e.target.value;
              onChange({ ...value, onlyContested: v === 'contestados', status: v === 'contestados' ? 'resolvido' : (v as ManagerFilter['status']) });
            }}
          >
            <option value="abertos">Abertos</option>
            <option value="recebido">Recebido</option>
            <option value="em_analise">Em andamento</option>
            <option value="resolvido">Resolvido</option>
            <option value="contestados">Contestados</option>
            <option value="todos">Todas as situações</option>
          </SelectField>
        )}
        {showStatus && (
          <SelectField label="Período" value={value.periodDays} onChange={(e) => set('periodDays', Number(e.target.value))}>
            <option value={0}>Todo o período</option>
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </SelectField>
        )}
      </div>
    </div>
  );
}
