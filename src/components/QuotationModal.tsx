import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { SupplierQuoteInput, ValidationErrors } from '../types';
import { FIELD_LIMITS } from '../types';
import {
  calculateSupplierQuote,
  parseOptionalCharge,
  validateQuoteForm,
} from '../utils/costCalc';
import { formatINR, formatQty } from '../utils/format';

interface QuotationModalProps {
  open: boolean;
  editingQuote: SupplierQuoteInput | null;
  requiredQty: number;
  unit: string;
  onClose: () => void;
  onSave: (quote: Omit<SupplierQuoteInput, 'id'>, existingId?: string) => void;
}

export function QuotationModal({
  open,
  editingQuote,
  requiredQty,
  unit,
  onClose,
  onSave,
}: QuotationModalProps) {
  const [supplierName, setSupplierName] = useState('');
  const [packSize, setPackSize] = useState('');
  const [pricePerPack, setPricePerPack] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [minOrderPacks, setMinOrderPacks] = useState('1');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingQuote) {
      setSupplierName(editingQuote.supplierName);
      setPackSize(String(editingQuote.packSize));
      setPricePerPack(String(editingQuote.pricePerPack));
      setDeliveryCharge(
        editingQuote.deliveryCharge === null ? '' : String(editingQuote.deliveryCharge),
      );
      setTaxAmount(editingQuote.taxAmount === null ? '' : String(editingQuote.taxAmount));
      setMinOrderPacks(String(editingQuote.minOrderPacks));
    } else {
      setSupplierName('');
      setPackSize('');
      setPricePerPack('');
      setDeliveryCharge('');
      setTaxAmount('');
      setMinOrderPacks('1');
    }
    setErrors({});
    setTimeout(() => firstInputRef.current?.focus(), 0);
  }, [open, editingQuote]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const preview = useMemo(() => {
    const ps = Number(packSize);
    const price = Number(pricePerPack);
    if (!Number.isFinite(ps) || ps <= 0 || !Number.isFinite(price) || price < 0) {
      return null;
    }
    const delParsed = parseOptionalCharge(deliveryCharge);
    const taxParsed = parseOptionalCharge(taxAmount);
    if (delParsed === 'invalid' || taxParsed === 'invalid') return null;
    const moq = Number(minOrderPacks);
    return calculateSupplierQuote(
      {
        id: 'preview',
        supplierName: supplierName || 'Supplier',
        packSize: ps,
        pricePerPack: price,
        deliveryCharge: delParsed,
        taxAmount: taxParsed,
        minOrderPacks: Number.isFinite(moq) && moq >= 1 ? Math.floor(moq) : 1,
      },
      requiredQty,
    );
  }, [supplierName, packSize, pricePerPack, deliveryCharge, taxAmount, minOrderPacks, requiredQty]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { errors: nextErrors, value } = validateQuoteForm({
      supplierName,
      packSize,
      pricePerPack,
      deliveryCharge,
      taxAmount,
      minOrderPacks,
    });
    if (!value) {
      setErrors(nextErrors);
      return;
    }
    onSave(value, editingQuote?.id);
    onClose();
  };

  const unitLabel = unit.trim() || 'units';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-overlay)] backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quotation-modal-title"
        className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 id="quotation-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
            {editingQuote ? 'Edit supplier quotation' : 'Add supplier quotation'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quotation form"
            className="p-2 -mr-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div>
            <label
              htmlFor="q-supplier-name"
              className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Supplier name
            </label>
            <input
              ref={firstInputRef}
              id="q-supplier-name"
              type="text"
              maxLength={FIELD_LIMITS.supplierNameMax}
              value={supplierName}
              aria-invalid={errors.supplierName ? true : undefined}
              onChange={(e) => {
                setSupplierName(e.target.value);
                if (errors.supplierName) setErrors((prev) => ({ ...prev, supplierName: undefined }));
              }}
              placeholder="e.g. Bharat Pack Solutions"
              className={`w-full h-11 px-3.5 text-sm text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                errors.supplierName
                  ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                  : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
              }`}
            />
            {errors.supplierName && (
              <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.supplierName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="q-pack-size"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Pack size ({unitLabel} per pack)
              </label>
              <input
                id="q-pack-size"
                type="number"
                min="0.01"
                step="any"
                inputMode="decimal"
                value={packSize}
                aria-invalid={errors.packSize ? true : undefined}
                onChange={(e) => {
                  setPackSize(e.target.value);
                  if (errors.packSize) setErrors((prev) => ({ ...prev, packSize: undefined }));
                }}
                placeholder="e.g. 25"
                className={`w-full h-11 px-3.5 text-sm font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                  errors.packSize
                    ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                    : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
                }`}
              />
              {errors.packSize && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.packSize}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="q-price-per-pack"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Price per pack (₹)
              </label>
              <input
                id="q-price-per-pack"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={pricePerPack}
                aria-invalid={errors.pricePerPack ? true : undefined}
                onChange={(e) => {
                  setPricePerPack(e.target.value);
                  if (errors.pricePerPack) setErrors((prev) => ({ ...prev, pricePerPack: undefined }));
                }}
                placeholder="e.g. 1250"
                className={`w-full h-11 px-3.5 text-sm font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                  errors.pricePerPack
                    ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                    : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
                }`}
              />
              {errors.pricePerPack && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.pricePerPack}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="q-delivery-charge"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Delivery charge (₹)
              </label>
              <input
                id="q-delivery-charge"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={deliveryCharge}
                aria-invalid={errors.deliveryCharge ? true : undefined}
                onChange={(e) => {
                  setDeliveryCharge(e.target.value);
                  if (errors.deliveryCharge) setErrors((prev) => ({ ...prev, deliveryCharge: undefined }));
                }}
                placeholder="Not confirmed"
                className={`w-full h-11 px-3.5 text-sm font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:font-sans placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                  errors.deliveryCharge
                    ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                    : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
                }`}
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {errors.deliveryCharge ? (
                  <span className="text-[var(--danger-text)]">{errors.deliveryCharge}</span>
                ) : (
                  'Leave blank if not confirmed. Type 0 if free.'
                )}
              </p>
            </div>

            <div>
              <label
                htmlFor="q-tax-amount"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Tax amount (₹)
              </label>
              <input
                id="q-tax-amount"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={taxAmount}
                aria-invalid={errors.taxAmount ? true : undefined}
                onChange={(e) => {
                  setTaxAmount(e.target.value);
                  if (errors.taxAmount) setErrors((prev) => ({ ...prev, taxAmount: undefined }));
                }}
                placeholder="Not confirmed"
                className={`w-full h-11 px-3.5 text-sm font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:font-sans placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                  errors.taxAmount
                    ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                    : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
                }`}
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {errors.taxAmount ? (
                  <span className="text-[var(--danger-text)]">{errors.taxAmount}</span>
                ) : (
                  'Leave blank if not confirmed. Type 0 if tax is zero.'
                )}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="q-min-order"
              className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Minimum order (packs)
            </label>
            <input
              id="q-min-order"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={minOrderPacks}
              aria-invalid={errors.minOrderPacks ? true : undefined}
              onChange={(e) => {
                setMinOrderPacks(e.target.value);
                if (errors.minOrderPacks) setErrors((prev) => ({ ...prev, minOrderPacks: undefined }));
              }}
              placeholder="1"
              className={`w-full sm:w-48 h-11 px-3.5 text-sm font-mono tabular-nums text-[var(--text-primary)] bg-[var(--bg-input)] border rounded-lg placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 ${
                errors.minOrderPacks
                  ? 'border-[var(--danger-input)] focus:ring-[var(--danger-ring)]'
                  : 'border-[var(--border-strong)] focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)]'
              }`}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {errors.minOrderPacks ? (
                <span className="text-[var(--danger-text)]">{errors.minOrderPacks}</span>
              ) : (
                'Smallest number of packs this supplier will sell (use 1 if no minimum).'
              )}
            </p>
          </div>

          {preview && (
            <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="text-[var(--text-secondary)] tabular-nums">
                <span className="font-medium text-[var(--text-primary)]">{preview.packsNeeded}</span>{' '}
                {preview.packsNeeded === 1 ? 'pack' : 'packs'}
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-[var(--text-primary)]">
                  {formatQty(preview.excessUnits)}
                </span>{' '}
                excess {unitLabel}
              </div>
              <div className="text-right">
                <span className="text-xs text-[var(--text-muted)] mr-2">Total cost</span>
                {preview.totalCost !== null ? (
                  <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {formatINR(preview.totalCost)}
                  </span>
                ) : (
                  <span className="font-medium text-[var(--warning-text)]">Not confirmed</span>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-strong)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-[var(--accent-ink)] bg-[var(--accent)] rounded-lg hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {editingQuote ? 'Save changes' : 'Add Quotation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
