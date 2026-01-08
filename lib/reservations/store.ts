"use client";

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PaymentRecord, ReservationDraft, ReservationProfile, Traveler, TripPreference, FixedDeparture } from './types';

const makeId = (prefix: string) => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch (e) {
    // ignore
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
};

const MADRID_LISBON_DEPARTURE: FixedDeparture = {
  code: 'MAD26-APR',
  label: 'April 10 – 21, 2026',
  startDate: '2026-04-10',
  endDate: '2026-04-21',
};

const emptyTrip: TripPreference = {
  travelers: 2,
  roomType: 'double',
  fixedDeparture: MADRID_LISBON_DEPARTURE,
  addons: {
    preArrival: false,
    easter: false,
    azores: false,
  },
};

const defaultDraft = (tourId: string, tourTitle: string): ReservationDraft => {
  const now = new Date().toISOString();
  return {
    id: makeId('draft'),
    tourId,
    tourTitle,
    createdAt: now,
    lastSavedAt: now,
    status: 'draft',
    trip: { ...emptyTrip },
    travelers: [],
    payments: [],
  };
};

type ReservationStore = {
  profile: ReservationProfile | null;
  activeDraft: ReservationDraft | null;
  activeReservationId: string | null;
  reservations: ReservationDraft[];
  registerProfile: (profile: ReservationProfile) => void;
  updateTrip: (input: Partial<TripPreference>) => void;
  toggleAddon: (key: keyof TripPreference['addons']) => void;
  setActiveTour: (tourId: string, tourTitle: string) => void;
  setActiveReservation: (reservationId: string) => void;
  addTraveler: (traveler: Omit<Traveler, 'id'>) => void;
  updateTraveler: (travelerId: string, update: Partial<Traveler>) => void;
  removeTraveler: (travelerId: string) => void;
  addPayment: (payment: Omit<PaymentRecord, 'id' | 'updatedAt'>) => void;
  updatePaymentStatus: (paymentId: string, status: PaymentRecord['status']) => void;
  submitReservation: () => ReservationDraft | null;
  clear: () => void;
};

const noopStorage: Storage = {
  length: 0,
  clear: () => {},
  getItem: () => null,
  key: () => null,
  removeItem: () => {},
  setItem: () => {},
} as Storage;

const storage = createJSONStorage<ReservationStore>(() => (typeof window === 'undefined' ? noopStorage : window.localStorage));

const useReservationStore = create<ReservationStore>()(
  persist(
    (set, get) => {
      const commitDraft = (draft: ReservationDraft) => {
        set((state) => {
          const shouldPersist = draft.status !== 'draft';
          const nextReservations = shouldPersist
            ? [...state.reservations.filter((r) => r.id !== draft.id), draft]
            : state.reservations;
          return {
            activeDraft: draft,
            reservations: nextReservations,
            activeReservationId: shouldPersist ? draft.id : state.activeReservationId,
          };
        });
      };

      const updateReservationField = (mutator: (draft: ReservationDraft) => ReservationDraft) => {
        const draft = get().activeDraft;
        if (!draft) return;
        const nextDraft = mutator(draft);
        commitDraft(nextDraft);
      };

      const buildReference = (tourId: string) => {
        const date = new Date();
        return `IBR-${tourId.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()}-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
      };

      return {
        profile: null,
        activeDraft: null,
        activeReservationId: null,
        reservations: [],
        registerProfile: (profile) => {
          set({ profile: { ...profile } });
        },
        setActiveTour: (tourId, tourTitle) => {
          const draft = get().activeDraft;
          if (draft && draft.tourId === tourId) return;
          commitDraft(defaultDraft(tourId, tourTitle));
        },
        setActiveReservation: (reservationId) => {
          const found = get().reservations.find((r) => r.id === reservationId);
          if (found) commitDraft({ ...found });
        },
        updateTrip: (input) => {
          updateReservationField((draft) => ({
            ...draft,
            trip: {
              ...draft.trip,
              ...input,
              addons: {
                ...draft.trip.addons,
                ...(input.addons || {}),
              },
            },
            lastSavedAt: new Date().toISOString(),
          }));
        },
        toggleAddon: (key) => {
          updateReservationField((draft) => ({
            ...draft,
            trip: {
              ...draft.trip,
              addons: {
                ...draft.trip.addons,
                [key]: !draft.trip.addons[key],
              },
            },
            lastSavedAt: new Date().toISOString(),
          }));
        },
        addTraveler: (traveler) => {
          updateReservationField((draft) => ({
            ...draft,
            travelers: [...draft.travelers, { id: makeId('trav'), ...traveler }],
            status: draft.status === 'draft' ? 'ready' : draft.status,
            lastSavedAt: new Date().toISOString(),
          }));
        },
        updateTraveler: (travelerId, update) => {
          updateReservationField((draft) => ({
            ...draft,
            travelers: draft.travelers.map((t) => (t.id === travelerId ? { ...t, ...update } : t)),
            lastSavedAt: new Date().toISOString(),
          }));
        },
        removeTraveler: (travelerId) => {
          updateReservationField((draft) => ({
            ...draft,
            travelers: draft.travelers.filter((t) => t.id !== travelerId),
            lastSavedAt: new Date().toISOString(),
          }));
        },
        addPayment: (payment) => {
          updateReservationField((draft) => {
            const rec: PaymentRecord = {
              id: makeId('pay'),
              updatedAt: new Date().toISOString(),
              ...payment,
            };
            return {
              ...draft,
              payments: [...draft.payments, rec],
              status: draft.status === 'draft' && draft.travelers.length > 0 ? 'ready' : draft.status,
              lastSavedAt: rec.updatedAt,
            };
          });
        },
        updatePaymentStatus: (paymentId, status) => {
          updateReservationField((draft) => ({
            ...draft,
            payments: draft.payments.map((p) => (p.id === paymentId ? { ...p, status, updatedAt: new Date().toISOString() } : p)),
            lastSavedAt: new Date().toISOString(),
          }));
        },
        submitReservation: () => {
          const draft = get().activeDraft;
          const profile = get().profile;
          if (!draft || !profile) return null;
          const next: ReservationDraft = {
            ...draft,
            status: 'submitted',
            referenceCode: draft.referenceCode || buildReference(draft.tourId),
            lastSavedAt: new Date().toISOString(),
          };
          commitDraft(next);
          return next;
        },
        // persist current activeDraft to server and replace with server-backed order
        submitReservationToServer: async () => {
          const draft = get().activeDraft;
          const profile = get().profile;
          if (!draft || !profile) return null;
          try {
            // optimistic: mark as submitting
            commitDraft({ ...draft, status: 'submitted' });
            const res = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'fixed',
                tourId: draft.tourId,
                tourTitle: draft.tourTitle,
                travelersCount: draft.travelers.length,
                extras: draft.trip.addons,
              }),
            });
            if (!res.ok) {
              const body = await res.json().catch(() => ({}));
              throw new Error(body.error || 'Order creation failed');
            }
            const body = await res.json();
            const order = body.order;
            // replace local draft with server order representation stored in reservations
            set((state) => ({
              reservations: [...state.reservations.filter((r) => r.id !== draft.id), { ...draft, id: order.id, status: order.status || 'submitted', referenceCode: order.reference_code || draft.referenceCode }],
              activeDraft: { ...draft, id: order.id, status: order.status || 'submitted', referenceCode: order.reference_code || draft.referenceCode },
              activeReservationId: order.id,
            }));
            return order;
          } catch (err) {
            // mark as draft again on failure
            commitDraft({ ...draft, status: 'draft' });
            throw err;
          }
        },
        clear: () => set({ profile: null, activeDraft: null, activeReservationId: null, reservations: [] }),
      };
    },
    {
      name: 'reservation-store-v1',
      storage,
    },
  ),
);

export default useReservationStore;
