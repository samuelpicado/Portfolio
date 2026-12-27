const YEARS = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'Noveno', 'Décimo'];
const TABS = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

export const dateOf = (day) => day && day.getFullYear() * 1e4 + day.getMonth() * 100 + day.getDate();

export function yearOf(day, start, dates) {
  if (!day) return Infinity;
  if (!start) return day.getFullYear();
  const early = day.getMonth() - start.getMonth() || day.getDate() - start.getDate();
  const year = day.getFullYear() - start.getFullYear() - (early < 0 ? 1 : 0);
  if (year >= 0) return year;
  return dates && dateOf(day) >= dateOf(dates) ? -1 : -2;
}

export function nameOf(year, start) {
  if (year === Infinity) return { name: 'Sin fecha', tab: 'más' };
  if (!start) return { name: String(year), tab: String(year) };
  if (year < 0) return year === -1 ? { name: 'Primeras citas', tab: 'citas' } : { name: 'Antes de todo', tab: 'antes' };
  return YEARS[year] ? { name: `${YEARS[year]} año`, tab: TABS[year] } : { name: `Año ${year + 1}`, tab: String(year + 1) };
}
