const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  const safe = Object.is(amount, -0) ? 0 : amount;
  if (Math.abs(safe - Math.round(safe)) < 0.005) {
    return inrWholeFormatter.format(Math.round(safe));
  }
  return inrFormatter.format(safe);
}

export function formatQty(value: number): string {
  const safe = Object.is(value, -0) ? 0 : value;
  return numberFormatter.format(safe);
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function singularizeUnit(unit: string): string {
  const clean = unit.trim();
  if (!clean) return 'unit';
  const lower = clean.toLowerCase();
  if (['pcs', 'kg', 'g', 'mg', 'ml', 'l', 'm', 'cm', 'mm', 'ft', 'in', 'oz', 'lb', 'lbs'].includes(lower)) {
    return clean;
  }
  if (/(ch|sh|ss|x|z)es$/i.test(clean)) {
    return clean.slice(0, -2);
  }
  if (clean.length > 2 && /s$/i.test(clean) && !/ss$/i.test(clean)) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function generateId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}_${ts}_${rand}`;
}
