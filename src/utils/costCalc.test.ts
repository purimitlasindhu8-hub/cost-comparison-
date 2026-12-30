import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeComparison,
  calculateSupplierQuote,
  parseOptionalCharge,
  validateQuoteForm,
} from './costCalc';
import { singularizeUnit } from './format';
import type { SupplierQuoteInput } from '../types';

test('parseOptionalCharge treats blank as null and typed 0 as free (0)', () => {
  assert.equal(parseOptionalCharge(''), null);
  assert.equal(parseOptionalCharge('   '), null);
  assert.equal(parseOptionalCharge('0'), 0);
  assert.equal(parseOptionalCharge('0.00'), 0);
  assert.equal(parseOptionalCharge('450.5'), 450.5);
  assert.equal(parseOptionalCharge('-10'), 'invalid');
  assert.equal(parseOptionalCharge('abc'), 'invalid');
});

test('calculateSupplierQuote rounds packs up, applies minimum order, and computes excess', () => {
  const quote: SupplierQuoteInput = {
    id: 'q1',
    supplierName: 'Apex Packaging',
    packSize: 25,
    pricePerPack: 1000,
    deliveryCharge: 500,
    taxAmount: 180,
    minOrderPacks: 1,
  };
  const res = calculateSupplierQuote(quote, 110);
  assert.equal(res.rawPacksNeeded, 5);
  assert.equal(res.packsNeeded, 5);
  assert.equal(res.minOrderApplied, false);
  assert.equal(res.totalUnitsBought, 125);
  assert.equal(res.excessUnits, 15);
  assert.equal(res.baseCost, 5000);
  assert.equal(res.totalCost, 5680);
  assert.equal(res.isFullyConfirmed, true);

  // Now enforce higher minimum order in packs
  const withMoq = calculateSupplierQuote({ ...quote, minOrderPacks: 8 }, 110);
  assert.equal(withMoq.rawPacksNeeded, 5);
  assert.equal(withMoq.packsNeeded, 8);
  assert.equal(withMoq.minOrderApplied, true);
  assert.equal(withMoq.totalUnitsBought, 200);
  assert.equal(withMoq.excessUnits, 90);
  assert.equal(withMoq.totalCost, 8680);
});

test('blank delivery or tax keeps totalCost null and never substitutes zero', () => {
  const qBlankDelivery: SupplierQuoteInput = {
    id: 'q1',
    supplierName: 'Quick Supply',
    packSize: 10,
    pricePerPack: 500,
    deliveryCharge: null,
    taxAmount: 0,
    minOrderPacks: 1,
  };
  const res = calculateSupplierQuote(qBlankDelivery, 20);
  assert.equal(res.isDeliveryConfirmed, false);
  assert.equal(res.isTaxConfirmed, true);
  assert.equal(res.isFullyConfirmed, false);
  assert.equal(res.totalCost, null);
  assert.equal(res.knownCost, 1000);
  assert.deepEqual(res.missingFields, ['delivery']);

  const qFree: SupplierQuoteInput = { ...qBlankDelivery, deliveryCharge: 0 };
  const resFree = calculateSupplierQuote(qFree, 20);
  assert.equal(resFree.isDeliveryConfirmed, true);
  assert.equal(resFree.isFullyConfirmed, true);
  assert.equal(resFree.totalCost, 1000);
});

test('analyzeComparison recommends lowest confirmed supplier and warns about cheaper unconfirmed quote', () => {
  const quotes: SupplierQuoteInput[] = [
    {
      id: 'a',
      supplierName: 'Budget Traders',
      packSize: 10,
      pricePerPack: 900,
      deliveryCharge: null, // missing delivery, base = 900 * 3 = 2700
      taxAmount: 0,
      minOrderPacks: 1,
    },
    {
      id: 'b',
      supplierName: 'Metro Mart',
      packSize: 10,
      pricePerPack: 1000,
      deliveryCharge: 200,
      taxAmount: 100, // total = 3300
      minOrderPacks: 1,
    },
    {
      id: 'c',
      supplierName: 'Prime Supplies',
      packSize: 10,
      pricePerPack: 1100,
      deliveryCharge: 0,
      taxAmount: 500, // total = 3800
      minOrderPacks: 1,
    },
  ];
  const analysis = analyzeComparison(quotes, 25, 'boxes');
  assert.equal(analysis.recommended?.supplierName, 'Metro Mart');
  assert.equal(analysis.recommended?.totalCost, 3300);
  assert.equal(analysis.hasWarning, true);
  assert.equal(analysis.potentiallyCheaperUnconfirmed.length, 1);
  assert.equal(analysis.potentiallyCheaperUnconfirmed[0].supplierName, 'Budget Traders');
  assert.ok(analysis.recommendationSentence.includes('Metro Mart'));
  assert.ok(analysis.recommendationSentence.includes('Budget Traders'));
});

test('analyzeComparison pauses recommendation when no supplier is confirmed', () => {
  const quotes: SupplierQuoteInput[] = [
    {
      id: 'a',
      supplierName: 'Unconfirmed One',
      packSize: 5,
      pricePerPack: 400,
      deliveryCharge: null,
      taxAmount: null,
      minOrderPacks: 1,
    },
  ];
  const analysis = analyzeComparison(quotes, 10, 'kg');
  assert.equal(analysis.recommended, null);
  assert.equal(analysis.hasWarning, true);
  assert.ok(analysis.recommendationSentence.toLowerCase().includes('no supplier can be recommended'));
});

test('validateQuoteForm catches missing or negative required fields while allowing blank charges', () => {
  const bad = validateQuoteForm({
    supplierName: ' ',
    packSize: '0',
    pricePerPack: '-5',
    deliveryCharge: '',
    taxAmount: '',
    minOrderPacks: '1.5',
  });
  assert.equal(bad.value, null);
  assert.ok(bad.errors.supplierName);
  assert.ok(bad.errors.packSize);
  assert.ok(bad.errors.pricePerPack);
  assert.ok(bad.errors.minOrderPacks);
  assert.equal(bad.errors.deliveryCharge, undefined);
  assert.equal(bad.errors.taxAmount, undefined);

  const good = validateQuoteForm({
    supplierName: 'Kaveri Packaging',
    packSize: '50',
    pricePerPack: '1200',
    deliveryCharge: '0',
    taxAmount: '',
    minOrderPacks: '2',
  });
  assert.deepEqual(good.errors, {});
  assert.equal(good.value?.deliveryCharge, 0);
  assert.equal(good.value?.taxAmount, null);
  assert.equal(good.value?.minOrderPacks, 2);
});

test('singularizeUnit handles boxes, packs, and metric abbreviations cleanly', () => {
  assert.equal(singularizeUnit('boxes'), 'box');
  assert.equal(singularizeUnit('packs'), 'pack');
  assert.equal(singularizeUnit('litres'), 'litre');
  assert.equal(singularizeUnit('batches'), 'batch');
  assert.equal(singularizeUnit('pcs'), 'pcs');
  assert.equal(singularizeUnit('kg'), 'kg');
  assert.equal(singularizeUnit(''), 'unit');
});
