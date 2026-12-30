import type {
  CalculatedQuote,
  ComparisonAnalysis,
  SupplierQuoteInput,
  ValidationErrors,
} from '../types';
import { FIELD_LIMITS } from '../types';
import { formatINR } from './format';

const FLOAT_EPSILON = 1e-9;

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundClean(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 10000) / 10000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Parses an optional numeric text input where blank means null ("Not confirmed")
 * and an explicit "0" parses to numeric 0 (free).
 */
export function parseOptionalCharge(raw: string): number | null | 'invalid' {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return 'invalid';
  return roundMoney(num);
}

export function validateQuoteForm(fields: {
  supplierName: string;
  packSize: string;
  pricePerPack: string;
  deliveryCharge: string;
  taxAmount: string;
  minOrderPacks: string;
}): { errors: ValidationErrors; value: Omit<SupplierQuoteInput, 'id'> | null } {
  const errors: ValidationErrors = {};

  const supplierName = fields.supplierName.trim();
  if (!supplierName) {
    errors.supplierName = 'Enter the supplier name.';
  } else if (supplierName.length > FIELD_LIMITS.supplierNameMax) {
    errors.supplierName = `Keep supplier name under ${FIELD_LIMITS.supplierNameMax} characters.`;
  }

  const packSize = Number(fields.packSize.trim());
  if (!fields.packSize.trim() || !Number.isFinite(packSize) || packSize <= 0) {
    errors.packSize = 'Pack size must be greater than 0.';
  } else if (packSize > FIELD_LIMITS.maxQuantityValue) {
    errors.packSize = 'Pack size is too large.';
  }

  const pricePerPack = Number(fields.pricePerPack.trim());
  if (!fields.pricePerPack.trim() || !Number.isFinite(pricePerPack) || pricePerPack < 0) {
    errors.pricePerPack = 'Enter a price of 0 or more.';
  } else if (pricePerPack > FIELD_LIMITS.maxCurrencyValue) {
    errors.pricePerPack = 'Price per pack is too large.';
  }

  const deliveryParsed = parseOptionalCharge(fields.deliveryCharge);
  if (deliveryParsed === 'invalid') {
    errors.deliveryCharge = 'Enter 0 or more, or leave blank if not confirmed.';
  } else if (deliveryParsed !== null && deliveryParsed > FIELD_LIMITS.maxCurrencyValue) {
    errors.deliveryCharge = 'Delivery charge is too large.';
  }

  const taxParsed = parseOptionalCharge(fields.taxAmount);
  if (taxParsed === 'invalid') {
    errors.taxAmount = 'Enter 0 or more, or leave blank if not confirmed.';
  } else if (taxParsed !== null && taxParsed > FIELD_LIMITS.maxCurrencyValue) {
    errors.taxAmount = 'Tax amount is too large.';
  }

  let minOrderPacks = 1;
  const minRaw = fields.minOrderPacks.trim();
  if (minRaw !== '') {
    const parsedMin = Number(minRaw);
    if (!Number.isFinite(parsedMin) || parsedMin < 1 || !Number.isInteger(parsedMin)) {
      errors.minOrderPacks = 'Minimum order must be a whole number (1 or more).';
    } else if (parsedMin > FIELD_LIMITS.maxMinOrderPacks) {
      errors.minOrderPacks = 'Minimum order is too large.';
    } else {
      minOrderPacks = parsedMin;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, value: null };
  }

  return {
    errors,
    value: {
      supplierName,
      packSize: roundClean(packSize),
      pricePerPack: roundMoney(pricePerPack),
      deliveryCharge: deliveryParsed as number | null,
      taxAmount: taxParsed as number | null,
      minOrderPacks,
    },
  };
}

export function calculateSupplierQuote(
  quote: SupplierQuoteInput,
  requiredQty: number,
): Omit<CalculatedQuote, 'rank' | 'isRecommended' | 'couldBeatRecommended'> {
  const safeRequired = Math.max(0, Number.isFinite(requiredQty) ? requiredQty : 0);
  const safePackSize = quote.packSize > 0 ? quote.packSize : 1;
  const safeMinOrder = Math.max(1, Math.ceil(Number.isFinite(quote.minOrderPacks) ? quote.minOrderPacks : 1));

  // Subtract a tiny epsilon before ceil so exact multiples like 100 / 0.1 don't round to 1001.
  const rawPacksNeeded = safeRequired === 0
    ? 0
    : Math.max(1, Math.ceil(safeRequired / safePackSize - FLOAT_EPSILON));

  const packsNeeded = safeRequired === 0 ? safeMinOrder : Math.max(rawPacksNeeded, safeMinOrder);
  const minOrderApplied = packsNeeded > rawPacksNeeded;
  const totalUnitsBought = roundClean(packsNeeded * safePackSize);
  const excessUnits = roundClean(Math.max(0, totalUnitsBought - safeRequired));
  const baseCost = roundMoney(packsNeeded * quote.pricePerPack);

  const isDeliveryConfirmed = quote.deliveryCharge !== null;
  const isTaxConfirmed = quote.taxAmount !== null;
  const isFullyConfirmed = isDeliveryConfirmed && isTaxConfirmed;

  const missingFields: Array<'delivery' | 'tax'> = [];
  if (!isDeliveryConfirmed) missingFields.push('delivery');
  if (!isTaxConfirmed) missingFields.push('tax');

  const knownCost = roundMoney(
    baseCost + (quote.deliveryCharge ?? 0) + (quote.taxAmount ?? 0),
  );
  const totalCost = isFullyConfirmed ? knownCost : null;
  const effectiveUnitCost =
    isFullyConfirmed && safeRequired > 0 ? roundMoney(knownCost / safeRequired) : null;
  const listUnitPrice = roundMoney(quote.pricePerPack / safePackSize);

  return {
    ...quote,
    minOrderPacks: safeMinOrder,
    rawPacksNeeded,
    packsNeeded,
    minOrderApplied,
    totalUnitsBought,
    excessUnits,
    baseCost,
    isDeliveryConfirmed,
    isTaxConfirmed,
    isFullyConfirmed,
    missingFields,
    knownCost,
    totalCost,
    effectiveUnitCost,
    listUnitPrice,
  };
}

function formatMissingList(fields: Array<'delivery' | 'tax'>): string {
  if (fields.length === 2) return 'delivery and tax';
  if (fields[0] === 'delivery') return 'delivery';
  return 'tax';
}

function joinNames(names: string[]): string {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function analyzeComparison(
  quotes: SupplierQuoteInput[],
  requiredQty: number,
  unit: string,
): ComparisonAnalysis {
  if (quotes.length === 0) {
    return {
      rankedQuotes: [],
      recommended: null,
      secondConfirmed: null,
      potentiallyCheaperUnconfirmed: [],
      unconfirmedQuotes: [],
      confirmedCount: 0,
      hasWarning: false,
      warningMessage: null,
      recommendationSentence:
        'Add at least one supplier quotation to find the cheapest total cost.',
    };
  }

  const calculated = quotes.map((q) => calculateSupplierQuote(q, requiredQty));

  // Sort by lowest comparable cost (final total when confirmed, minimum known cost when unconfirmed).
  // Confirmed quotes win ties because their cost cannot rise further.
  const sortedBase = [...calculated].sort((a, b) => {
    const costA = a.totalCost ?? a.knownCost;
    const costB = b.totalCost ?? b.knownCost;
    if (Math.abs(costA - costB) > FLOAT_EPSILON) return costA - costB;
    if (a.isFullyConfirmed !== b.isFullyConfirmed) {
      return a.isFullyConfirmed ? -1 : 1;
    }
    return a.excessUnits - b.excessUnits;
  });

  const confirmedQuotes = sortedBase.filter((q) => q.isFullyConfirmed);
  const unconfirmedQuotesBase = sortedBase.filter((q) => !q.isFullyConfirmed);
  const recommendedBase = confirmedQuotes.length > 0 ? confirmedQuotes[0] : null;
  const secondConfirmedBase = confirmedQuotes.length > 1 ? confirmedQuotes[1] : null;

  const potentiallyCheaperIds = new Set<string>();
  if (recommendedBase && recommendedBase.totalCost !== null) {
    for (const q of unconfirmedQuotesBase) {
      if (q.knownCost < recommendedBase.totalCost - FLOAT_EPSILON) {
        potentiallyCheaperIds.add(q.id);
      }
    }
  }

  const rankedQuotes: CalculatedQuote[] = sortedBase.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isRecommended: recommendedBase !== null && item.id === recommendedBase.id,
    couldBeatRecommended: potentiallyCheaperIds.has(item.id),
  }));

  const recommended = rankedQuotes.find((q) => q.isRecommended) ?? null;
  const secondConfirmed = secondConfirmedBase
    ? rankedQuotes.find((q) => q.id === secondConfirmedBase.id) ?? null
    : null;
  const potentiallyCheaperUnconfirmed = rankedQuotes.filter((q) => q.couldBeatRecommended);
  const unconfirmedQuotes = rankedQuotes.filter((q) => !q.isFullyConfirmed);

  const unitLabel = unit.trim() || 'units';

  let hasWarning = false;
  let warningMessage: string | null = null;
  let recommendationSentence: string;

  if (!recommended || recommended.totalCost === null) {
    hasWarning = true;
    const names = joinNames(unconfirmedQuotes.map((q) => q.supplierName));
    warningMessage = `${names} ${unconfirmedQuotes.length === 1 ? 'has' : 'have'} unconfirmed delivery or tax charges, so a final recommendation is paused.`;
    recommendationSentence =
      'No supplier can be recommended yet until at least one quotation has both delivery and tax confirmed.';
  } else {
    if (potentiallyCheaperUnconfirmed.length > 0) {
      hasWarning = true;
      const details = potentiallyCheaperUnconfirmed.map(
        (q) => `${q.supplierName} (missing ${formatMissingList(q.missingFields)})`,
      );
      warningMessage = `${joinNames(details)} could still be cheaper than ${recommended.supplierName} once unconfirmed charges are added.`;
      recommendationSentence = `${recommended.supplierName} is the cheapest confirmed option at ${formatINR(recommended.totalCost)}, though ${joinNames(potentiallyCheaperUnconfirmed.map((q) => q.supplierName))} could cost less once missing charges are confirmed.`;
    } else if (secondConfirmed && secondConfirmed.totalCost !== null) {
      const savings = roundMoney(secondConfirmed.totalCost - recommended.totalCost);
      if (savings > 0) {
        const cheaperUnitNote =
          recommended.listUnitPrice > secondConfirmed.listUnitPrice + FLOAT_EPSILON
            ? ' despite a higher price per unit'
            : '';
        recommendationSentence = `${recommended.supplierName} is the cheapest confirmed option at ${formatINR(recommended.totalCost)}, saving ${formatINR(savings)} compared to ${secondConfirmed.supplierName}${cheaperUnitNote}.`;
      } else {
        const excessText =
          recommended.excessUnits === 0
            ? 'no excess stock'
            : `${recommended.excessUnits} extra ${unitLabel}`;
        recommendationSentence = `${recommended.supplierName} ties for the lowest confirmed total cost at ${formatINR(recommended.totalCost)} with ${excessText}.`;
      }
    } else if (unconfirmedQuotes.length > 0) {
      recommendationSentence = `${recommended.supplierName} is the only confirmed option at ${formatINR(recommended.totalCost)}, and no unconfirmed quote can beat it even with free delivery and tax.`;
    } else {
      recommendationSentence = `${recommended.supplierName} is the cheapest confirmed option at ${formatINR(recommended.totalCost)} including delivery and tax.`;
    }
  }

  return {
    rankedQuotes,
    recommended,
    secondConfirmed,
    potentiallyCheaperUnconfirmed,
    unconfirmedQuotes,
    confirmedCount: confirmedQuotes.length,
    hasWarning,
    warningMessage,
    recommendationSentence,
  };
}
