import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ComparisonRecord,
  ComparisonSummary,
  SupplierQuoteInput,
} from '../types';
import { FIELD_LIMITS } from '../types';
import { analyzeComparison } from '../utils/costCalc';

const LOCAL_STORAGE_KEY = 'true_cost_compare_history_v1';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function buildComparisonSummary(record: ComparisonRecord): ComparisonSummary {
  const analysis = analyzeComparison(record.quotes, record.requiredQty, record.unit);
  return {
    id: record.id,
    itemName: record.itemName,
    requiredQty: record.requiredQty,
    unit: record.unit,
    supplierCount: record.quotes.length,
    confirmedCount: analysis.confirmedCount,
    recommendedSupplier: analysis.recommended?.supplierName ?? null,
    recommendedTotal: analysis.recommended?.totalCost ?? null,
    hasWarning: analysis.hasWarning,
    recommendationSentence: analysis.recommendationSentence,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    source: record.source,
  };
}

export function loadLocalComparisons(): ComparisonRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is ComparisonRecord => Boolean(item && typeof item.id === 'string'))
      .map((item) => ({
        ...item,
        source: 'local' as const,
        quotes: Array.isArray(item.quotes)
          ? item.quotes.map((q) => ({
              ...q,
              deliveryCharge: typeof q.deliveryCharge === 'number' ? q.deliveryCharge : null,
              taxAmount: typeof q.taxAmount === 'number' ? q.taxAmount : null,
            }))
          : [],
      }))
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  } catch {
    return [];
  }
}

export function saveLocalComparison(record: ComparisonRecord): ComparisonRecord[] {
  const existing = loadLocalComparisons();
  const now = new Date().toISOString();
  const cleanQuotes = record.quotes.slice(0, FIELD_LIMITS.maxQuotesPerComparison);
  const nextRecord: ComparisonRecord = {
    ...record,
    itemName: sanitizeString(record.itemName, FIELD_LIMITS.itemNameMax),
    unit: sanitizeString(record.unit, FIELD_LIMITS.unitMax) || 'units',
    quotes: cleanQuotes,
    createdAt: record.createdAt || now,
    updatedAt: now,
    source: 'local',
  };
  const filtered = existing.filter((item) => item.id !== nextRecord.id);
  const updated = [nextRecord, ...filtered].slice(0, 50);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues on restricted browsers
  }
  return updated;
}

export function deleteLocalComparison(comparisonId: string): ComparisonRecord[] {
  const filtered = loadLocalComparisons().filter((item) => item.id !== comparisonId);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage quota issues
  }
  return filtered;
}

export async function listCloudComparisons(userId: string): Promise<ComparisonSummary[]> {
  const path = `users/${userId}/comparisons`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      orderBy('updatedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        itemName: String(data.itemName ?? ''),
        requiredQty: Number(data.requiredQty ?? 0),
        unit: String(data.unit ?? 'units'),
        supplierCount: Number(data.supplierCount ?? 0),
        confirmedCount: Number(data.confirmedCount ?? 0),
        recommendedSupplier: data.recommendedSupplier ? String(data.recommendedSupplier) : null,
        recommendedTotal:
          typeof data.recommendedTotal === 'number' ? data.recommendedTotal : null,
        hasWarning: Boolean(data.hasWarning),
        recommendationSentence: String(data.recommendationSentence ?? ''),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        source: 'cloud',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCloudComparison(
  userId: string,
  comparisonId: string,
): Promise<ComparisonRecord | null> {
  const compPath = `users/${userId}/comparisons/${comparisonId}`;
  try {
    const compSnap = await getDoc(doc(db, compPath));
    if (!compSnap.exists()) return null;
    const compData = compSnap.data();

    const quotesPath = `${compPath}/quotes`;
    const quotesQuery = query(
      collection(db, quotesPath),
      where('ownerId', '==', userId),
      limit(FIELD_LIMITS.maxQuotesPerComparison),
    );
    const quotesSnap = await getDocs(quotesQuery);
    const quotes: SupplierQuoteInput[] = quotesSnap.docs.map((d) => {
      const qData = d.data();
      return {
        id: d.id,
        supplierName: String(qData.supplierName ?? ''),
        packSize: Number(qData.packSize ?? 1),
        pricePerPack: Number(qData.pricePerPack ?? 0),
        deliveryCharge:
          typeof qData.deliveryCharge === 'number' ? qData.deliveryCharge : null,
        taxAmount: typeof qData.taxAmount === 'number' ? qData.taxAmount : null,
        minOrderPacks: Number(qData.minOrderPacks ?? 1),
      };
    });

    return {
      id: compSnap.id,
      itemName: String(compData.itemName ?? ''),
      requiredQty: Number(compData.requiredQty ?? 1),
      unit: String(compData.unit ?? 'units'),
      quotes,
      createdAt: toIsoString(compData.createdAt),
      updatedAt: toIsoString(compData.updatedAt),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, compPath);
  }
}

export async function saveCloudComparison(
  userId: string,
  record: ComparisonRecord,
): Promise<ComparisonSummary> {
  const compPath = `users/${userId}/comparisons/${record.id}`;
  const quotesPath = `${compPath}/quotes`;
  const cleanItemName = sanitizeString(record.itemName, FIELD_LIMITS.itemNameMax);
  const cleanUnit = sanitizeString(record.unit, FIELD_LIMITS.unitMax) || 'units';
  const cleanQuotes = record.quotes.slice(0, FIELD_LIMITS.maxQuotesPerComparison);
  const analysis = analyzeComparison(cleanQuotes, record.requiredQty, cleanUnit);

  try {
    const compRef = doc(db, compPath);
    const existingComp = await getDoc(compRef);
    const existingQuotesSnap = existingComp.exists()
      ? await getDocs(
          query(
            collection(db, quotesPath),
            where('ownerId', '==', userId),
            limit(FIELD_LIMITS.maxQuotesPerComparison + 10),
          ),
        )
      : null;

    const batch = writeBatch(db);
    const basePayload = {
      ownerId: userId,
      itemName: cleanItemName,
      requiredQty: record.requiredQty,
      unit: cleanUnit,
      supplierCount: cleanQuotes.length,
      confirmedCount: analysis.confirmedCount,
      recommendedSupplier: analysis.recommended
        ? sanitizeString(analysis.recommended.supplierName, FIELD_LIMITS.supplierNameMax)
        : '',
      recommendedTotal: analysis.recommended?.totalCost ?? null,
      hasWarning: analysis.hasWarning,
      recommendationSentence: sanitizeString(
        analysis.recommendationSentence,
        FIELD_LIMITS.recommendationSentenceMax,
      ),
      updatedAt: serverTimestamp(),
    };

    if (existingComp.exists()) {
      batch.update(compRef, basePayload);
    } else {
      batch.set(compRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }

    const existingQuoteIds = new Set(existingQuotesSnap?.docs.map((d) => d.id) ?? []);
    const incomingQuoteIds = new Set(cleanQuotes.map((q) => q.id));

    for (const q of cleanQuotes) {
      const qRef = doc(db, quotesPath, q.id);
      const qPayload = {
        ownerId: userId,
        comparisonId: record.id,
        supplierName: sanitizeString(q.supplierName, FIELD_LIMITS.supplierNameMax),
        packSize: q.packSize,
        pricePerPack: q.pricePerPack,
        deliveryCharge: q.deliveryCharge === null ? null : q.deliveryCharge,
        taxAmount: q.taxAmount === null ? null : q.taxAmount,
        minOrderPacks: Math.max(1, Math.round(q.minOrderPacks)),
        updatedAt: serverTimestamp(),
      };
      if (existingQuoteIds.has(q.id)) {
        batch.update(qRef, qPayload);
      } else {
        batch.set(qRef, {
          ...qPayload,
          createdAt: serverTimestamp(),
        });
      }
    }

    if (existingQuotesSnap) {
      for (const oldDoc of existingQuotesSnap.docs) {
        if (!incomingQuoteIds.has(oldDoc.id)) {
          batch.delete(oldDoc.ref);
        }
      }
    }

    await batch.commit();

    const now = new Date().toISOString();
    return {
      id: record.id,
      itemName: cleanItemName,
      requiredQty: record.requiredQty,
      unit: cleanUnit,
      supplierCount: cleanQuotes.length,
      confirmedCount: analysis.confirmedCount,
      recommendedSupplier: analysis.recommended?.supplierName ?? null,
      recommendedTotal: analysis.recommended?.totalCost ?? null,
      hasWarning: analysis.hasWarning,
      recommendationSentence: analysis.recommendationSentence,
      createdAt: existingComp.exists() ? toIsoString(existingComp.data().createdAt) : now,
      updatedAt: now,
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, compPath);
  }
}

export async function deleteCloudComparison(
  userId: string,
  comparisonId: string,
): Promise<void> {
  const compPath = `users/${userId}/comparisons/${comparisonId}`;
  const quotesPath = `${compPath}/quotes`;
  try {
    const quotesSnap = await getDocs(
      query(
        collection(db, quotesPath),
        where('ownerId', '==', userId),
        limit(FIELD_LIMITS.maxQuotesPerComparison + 10),
      ),
    );
    const batch = writeBatch(db);
    for (const qDoc of quotesSnap.docs) {
      batch.delete(qDoc.ref);
    }
    batch.delete(doc(db, compPath));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, compPath);
  }
}
