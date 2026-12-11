import {
  Participant,
  ParticipantCalculation,
  ParticipantShareSegment,
  RoundSegment,
  TableCalculationResult,
} from '../types';

const SERVICE_FEE_RATE = 0.1;

/** Formats a list of 1-based beer numbers (e.g. [1,2,3, 7, 9,10]) into "Nº 1 à 3, Nº 7, Nº 9 à 10" */
export function formatBeerRanges(beers: number[]): string {
  if (beers.length === 0) return '';
  const sorted = [...beers].sort((a, b) => a - b);
  const ranges: string[] = [];

  let rangeStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    if (current === prev + 1) {
      prev = current;
    } else {
      ranges.push(rangeStart === prev ? `Nº ${rangeStart}` : `Nº ${rangeStart} à ${prev}`);
      rangeStart = current;
      prev = current;
    }
  }
  ranges.push(rangeStart === prev ? `Nº ${rangeStart}` : `Nº ${rangeStart} à ${prev}`);

  return ranges.join(', ');
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function calculateTableSplit(
  totalBeers: number,
  beerPrice: number,
  includeServiceFee: boolean,
  participants: Participant[]
): TableCalculationResult {
  const safeBeers = Math.max(0, Math.floor(totalBeers || 0));
  const safePrice = Math.max(0, Number.isFinite(beerPrice) ? beerPrice : 0);
  const feeMultiplier = includeServiceFee ? 1 + SERVICE_FEE_RATE : 1;

  const beersSubtotal = safeBeers * safePrice;
  const extrasSubtotal = participants.reduce((acc, p) => {
    const pExtras = Array.isArray(p.extras)
      ? p.extras.reduce((sum, item) => sum + Math.max(0, item.amount || 0), 0)
      : 0;
    return acc + pExtras;
  }, 0);

  const billSubtotal = beersSubtotal + extrasSubtotal;
  const billServiceFee = includeServiceFee ? billSubtotal * SERVICE_FEE_RATE : 0;
  const billGrandTotal = billSubtotal + billServiceFee;

  const unassignedBeers: number[] = [];

  // Per-participant accumulators for beers
  const equivBottlesMap = new Map<string, number>();
  const beersPresentMap = new Map<string, number>();
  const beerSubtotalBaseMap = new Map<string, number>();
  const personSegmentsMap = new Map<string, ParticipantShareSegment[]>();

  for (const p of participants) {
    equivBottlesMap.set(p.id, 0);
    beersPresentMap.set(p.id, 0);
    beerSubtotalBaseMap.set(p.id, 0);
    personSegmentsMap.set(p.id, []);
  }

  // Group consecutive beers with identical participant sets into segments
  const roundSegments: RoundSegment[] = [];
  let currentSegmentKey = '';
  let currentSegment: RoundSegment | null = null;

  for (let beerNum = 1; beerNum <= safeBeers; beerNum++) {
    const active = participants.filter((p) => {
      const start = Math.max(1, Math.floor(p.arrivalBeer || 1));
      const end =
        p.departureBeer !== null && p.departureBeer !== undefined
          ? Math.floor(p.departureBeer)
          : safeBeers;
      return beerNum >= start && beerNum <= end;
    });

    if (active.length === 0) {
      unassignedBeers.push(beerNum);
      currentSegmentKey = '__EMPTY__';
      currentSegment = null;
      continue;
    }

    const shareBottles = 1 / active.length;
    const sharePriceBase = safePrice / active.length;

    for (const p of active) {
      equivBottlesMap.set(p.id, (equivBottlesMap.get(p.id) ?? 0) + shareBottles);
      beersPresentMap.set(p.id, (beersPresentMap.get(p.id) ?? 0) + 1);
      beerSubtotalBaseMap.set(p.id, (beerSubtotalBaseMap.get(p.id) ?? 0) + sharePriceBase);

      const pSegs = personSegmentsMap.get(p.id)!;
      const lastSeg = pSegs[pSegs.length - 1];
      if (lastSeg && lastSeg.endBeer === beerNum - 1 && lastSeg.splitAmong === active.length) {
        lastSeg.endBeer = beerNum;
        lastSeg.beerCount += 1;
        lastSeg.subtotalBase += sharePriceBase;
        lastSeg.subtotalWithFee = lastSeg.subtotalBase * feeMultiplier;
      } else {
        pSegs.push({
          startBeer: beerNum,
          endBeer: beerNum,
          beerCount: 1,
          splitAmong: active.length,
          subtotalBase: sharePriceBase,
          subtotalWithFee: sharePriceBase * feeMultiplier,
        });
      }
    }

    const key = active.map((a) => a.id).join('|');
    if (currentSegment && currentSegmentKey === key) {
      currentSegment.endBeer = beerNum;
      currentSegment.beerCount += 1;
      currentSegment.costPerPersonBase =
        (currentSegment.beerCount * safePrice) / active.length;
      currentSegment.costPerPersonWithFee =
        currentSegment.costPerPersonBase * feeMultiplier;
    } else {
      currentSegmentKey = key;
      currentSegment = {
        startBeer: beerNum,
        endBeer: beerNum,
        beerCount: 1,
        participantIds: active.map((a) => a.id),
        participantNames: active.map((a) => a.name || 'Sem nome'),
        costPerPersonBase: sharePriceBase,
        costPerPersonWithFee: sharePriceBase * feeMultiplier,
      };
      roundSegments.push(currentSegment);
    }
  }

  let assignedSubtotal = 0;
  let paidOnMachineTotal = 0;

  const participantResults: ParticipantCalculation[] = participants.map((p) => {
    const beerSubtotalBase = beerSubtotalBaseMap.get(p.id) ?? 0;
    const extrasSubtotalBase = Array.isArray(p.extras)
      ? p.extras.reduce((sum, item) => sum + Math.max(0, item.amount || 0), 0)
      : 0;
    const subtotalBase = beerSubtotalBase + extrasSubtotalBase;
    const serviceFeeAmount = includeServiceFee ? subtotalBase * SERVICE_FEE_RATE : 0;
    const totalToPay = subtotalBase + serviceFeeAmount;
    const effectiveEndBeer =
      p.departureBeer !== null && p.departureBeer !== undefined
        ? Math.min(safeBeers, Math.max(p.arrivalBeer, Math.floor(p.departureBeer)))
        : safeBeers;

    assignedSubtotal += subtotalBase;
    if (p.paidOnMachine) {
      paidOnMachineTotal += totalToPay;
    }

    return {
      participant: p,
      effectiveEndBeer,
      beersPresent: beersPresentMap.get(p.id) ?? 0,
      equivalentBottles: equivBottlesMap.get(p.id) ?? 0,
      beerSubtotalBase,
      extrasSubtotalBase,
      subtotalBase,
      serviceFeeAmount,
      totalToPay,
      segments: personSegmentsMap.get(p.id) ?? [],
    };
  });

  const assignedGrandTotal = includeServiceFee
    ? assignedSubtotal * (1 + SERVICE_FEE_RATE)
    : assignedSubtotal;

  const remainingOnTableTotal = Math.max(0, billGrandTotal - paidOnMachineTotal);

  return {
    beersSubtotal,
    extrasSubtotal,
    billSubtotal,
    billServiceFee,
    billGrandTotal,
    assignedSubtotal,
    assignedGrandTotal,
    paidOnMachineTotal,
    remainingOnTableTotal,
    unassignedBeers,
    unassignedRangesLabel: formatBeerRanges(unassignedBeers),
    roundSegments,
    participantResults,
  };
}
