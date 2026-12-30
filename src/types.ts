export interface SupplierQuoteInput {
  id: string;
  supplierName: string;
  packSize: number;
  pricePerPack: number;
  /** null means left blank ("Not confirmed"); 0 means explicitly typed free. */
  deliveryCharge: number | null;
  /** null means left blank ("Not confirmed"); 0 means explicitly typed ₹0. */
  taxAmount: number | null;
  /** Minimum order quantity expressed in packs (at least 1). */
  minOrderPacks: number;
}

export interface CalculatedQuote extends SupplierQuoteInput {
  rawPacksNeeded: number;
  packsNeeded: number;
  minOrderApplied: boolean;
  totalUnitsBought: number;
  excessUnits: number;
  baseCost: number;
  isDeliveryConfirmed: boolean;
  isTaxConfirmed: boolean;
  isFullyConfirmed: boolean;
  missingFields: Array<'delivery' | 'tax'>;
  /** Minimum possible total (packs × price + confirmed delivery + confirmed tax). Never shown as final total when unconfirmed. */
  knownCost: number;
  /** Final confirmed total cost, or null when delivery or tax is not confirmed. */
  totalCost: number | null;
  /** Effective cost per required unit (totalCost / requiredQty), or null when unconfirmed. */
  effectiveUnitCost: number | null;
  /** Base price per single unit (pricePerPack / packSize) to contrast unit price vs true cost. */
  listUnitPrice: number;
  rank: number;
  isRecommended: boolean;
  couldBeatRecommended: boolean;
}

export interface ComparisonAnalysis {
  rankedQuotes: CalculatedQuote[];
  recommended: CalculatedQuote | null;
  secondConfirmed: CalculatedQuote | null;
  potentiallyCheaperUnconfirmed: CalculatedQuote[];
  unconfirmedQuotes: CalculatedQuote[];
  confirmedCount: number;
  hasWarning: boolean;
  warningMessage: string | null;
  recommendationSentence: string;
}

export interface ComparisonRecord {
  id: string;
  itemName: string;
  requiredQty: number;
  unit: string;
  quotes: SupplierQuoteInput[];
  createdAt: string;
  updatedAt: string;
  source: 'local' | 'cloud';
}

export interface ComparisonSummary {
  id: string;
  itemName: string;
  requiredQty: number;
  unit: string;
  supplierCount: number;
  confirmedCount: number;
  recommendedSupplier: string | null;
  recommendedTotal: number | null;
  hasWarning: boolean;
  recommendationSentence: string;
  createdAt: string;
  updatedAt: string;
  source: 'local' | 'cloud';
}

export type ValidationErrors = Partial<Record<
  'supplierName' | 'packSize' | 'pricePerPack' | 'deliveryCharge' | 'taxAmount' | 'minOrderPacks',
  string
>>;

export const FIELD_LIMITS = {
  itemNameMax: 120,
  unitMax: 32,
  supplierNameMax: 120,
  recommendationSentenceMax: 400,
  maxQuotesPerComparison: 30,
  maxCurrencyValue: 100000000,
  maxQuantityValue: 10000000,
  maxMinOrderPacks: 1000000,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;
