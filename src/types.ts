export type AppMode = 'quick' | 'live';

export interface ExtraConsumption {
  id: string;
  label: string;
  /** Menu base price (receives 10% when table service fee is active) */
  amount: number;
}

export interface Participant {
  id: string;
  name: string;
  /** 1-based beer number when the person started drinking */
  arrivalBeer: number;
  /** 1-based beer number when the person stopped/left, or null if staying until the end */
  departureBeer: number | null;
  /** Individual extras such as food dishes, drinks, skewers, etc. */
  extras: ExtraConsumption[];
  /** Visual helper to mark people who already paid their share on the card machine */
  paidOnMachine: boolean;
}

export interface BeerHistoryEntry {
  beerNumber: number;
  timestamp: string;
}

export interface TableSession {
  mode: AppMode;
  beerLabel: string;
  beerPrice: number;
  totalBeers: number;
  includeServiceFee: boolean;
  participants: Participant[];
  beerHistory: BeerHistoryEntry[];
  frequentFriends: string[];
}

export interface RoundSegment {
  startBeer: number;
  endBeer: number;
  beerCount: number;
  participantIds: string[];
  participantNames: string[];
  costPerPersonBase: number;
  costPerPersonWithFee: number;
}

export interface ParticipantShareSegment {
  startBeer: number;
  endBeer: number;
  beerCount: number;
  splitAmong: number;
  subtotalBase: number;
  subtotalWithFee: number;
}

export interface ParticipantCalculation {
  participant: Participant;
  effectiveEndBeer: number;
  /** How many bottles were opened while this person was active at the table */
  beersPresent: number;
  /** Sum of (1 / activePeople) across each bottle they participated in */
  equivalentBottles: number;
  beerSubtotalBase: number;
  extrasSubtotalBase: number;
  subtotalBase: number;
  serviceFeeAmount: number;
  totalToPay: number;
  segments: ParticipantShareSegment[];
}

export interface TableCalculationResult {
  beersSubtotal: number;
  extrasSubtotal: number;
  billSubtotal: number;
  billServiceFee: number;
  billGrandTotal: number;
  assignedSubtotal: number;
  assignedGrandTotal: number;
  paidOnMachineTotal: number;
  remainingOnTableTotal: number;
  unassignedBeers: number[];
  unassignedRangesLabel: string;
  roundSegments: RoundSegment[];
  participantResults: ParticipantCalculation[];
}
