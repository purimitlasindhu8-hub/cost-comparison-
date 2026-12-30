import { COMMON_UNITS, RELATED_ITEM_NAMES } from '../data/seedData';
import { FIELD_LIMITS } from '../types';

interface ItemRequirementsBarProps {
  itemName: string;
  requiredQty: string;
  unit: string;
  qtyError: string | null;
  onItemNameChange: (value: string) => void;
  onRequiredQtyChange: (value: string) => void;
  onUnitChange: (value: string) => void;
}

export function ItemRequirementsBar({
  itemName,
  requiredQty,
  unit,
  qtyError,
  onItemNameChange,
  onRequiredQtyChange,
  onUnitChange,
}: ItemRequirementsBarProps) {
  return (
    <section
      aria-label="Purchase requirement"
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 transition-colors"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="md:col-span-6">
          <label
            htmlFor="item-name-input"
            className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Item name
          </label>
          <input
            id="item-name-input"
            type="text"
            list="related-items-list"
            value={itemName}
            maxLength={FIELD_LIMITS.itemNameMax}
            onChange={(e) => onItemNameChange(e.target.value)}
            placeholder="e.g. A4 Copier Paper, Corrugated Boxes"
            className="w-full h-11 px-3.5 text-[15px] text-[var(--text-primary)] bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)] transition-colors"
          />
          <datalist id="related-items-list">
            {RELATED_ITEM_NAMES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="required-qty-input"
            className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Required quantity
          </label>
          <input
            id="required-qty-input"
            type="number"
            min="0.01"
            step="any"
            inputMode="decimal"
            value={requiredQty}
            aria-invalid={qtyError ? true : undefined}
            aria-describedby={qtyError ? 'required-qty-error' : undefined}
            onChange={(e) => onRequiredQtyChange(e.target.value)}
            placeholder="e.g. 130"
            className={`w-full h-11 px-3.5 text-[15px] font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 transition-colors ${
              qtyError
                ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)] focus:border-[var(--danger-input)]'
                : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
            }`}
          />
          {qtyError && (
            <p id="required-qty-error" className="mt-1.5 text-xs text-[var(--danger-text)]">
              {qtyError}
            </p>
          )}
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="unit-input"
            className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Unit
          </label>
          <input
            id="unit-input"
            type="text"
            list="common-units-list"
            value={unit}
            maxLength={FIELD_LIMITS.unitMax}
            onChange={(e) => onUnitChange(e.target.value)}
            placeholder="e.g. boxes, kg, pcs"
            className="w-full h-11 px-3.5 text-[15px] text-[var(--text-primary)] bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)] transition-colors"
          />
          <datalist id="common-units-list">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>
    </section>
  );
}
