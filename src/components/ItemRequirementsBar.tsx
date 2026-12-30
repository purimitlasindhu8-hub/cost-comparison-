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
      className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="md:col-span-6">
          <label
            htmlFor="item-name-input"
            className="block text-sm font-medium text-[#374151] mb-1.5"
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
            className="w-full h-11 px-3.5 text-[15px] text-[#111827] bg-white border border-[#D1D5DB] rounded-lg placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C] transition-colors"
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
            className="block text-sm font-medium text-[#374151] mb-1.5"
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
            className={`w-full h-11 px-3.5 text-[15px] font-mono tabular-nums text-[#111827] bg-white border rounded-lg placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 transition-colors ${
              qtyError
                ? 'border-[#DC2626] focus:ring-[#DC2626]/20 focus:border-[#DC2626]'
                : 'border-[#D1D5DB] focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]'
            }`}
          />
          {qtyError && (
            <p id="required-qty-error" className="mt-1.5 text-xs text-[#B91C1C]">
              {qtyError}
            </p>
          )}
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="unit-input"
            className="block text-sm font-medium text-[#374151] mb-1.5"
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
            className="w-full h-11 px-3.5 text-[15px] text-[#111827] bg-white border border-[#D1D5DB] rounded-lg placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C] transition-colors"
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
