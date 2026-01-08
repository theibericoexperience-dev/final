"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signIn } from 'next-auth/react';
import useReservationStore from '../../lib/reservations/store';
import type { ReservationProfile, TripPreference } from '../../lib/reservations/types';
import { createOrder } from '../../lib/domain/orders/api';

export type ReservationTabProps = {
  tourId: string;
  tourTitle: string;
};

const ADDONS = [
  { key: 'preArrival', label: 'Barcelona pre-arrival' },
  { key: 'easter', label: 'Spain Easter week' },
  { key: 'azores', label: 'Azores extension' },
] as const;

const formatDate = (value?: string) => {
  if (!value) return '';
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
  } catch (e) {
    return value;
  }
};

export default function ReservationTab({ tourId, tourTitle }: ReservationTabProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const {
    profile,
    activeDraft,
    registerProfile,
    setActiveTour,
    updateTrip,
    toggleAddon,
    submitReservation,
  } = useReservationStore();

  const [profileForm, setProfileForm] = useState<ReservationProfile>(() => ({
    firstName: profile?.firstName || '',
    lastName: profile?.lastName || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    password: '',
    countryCode: profile?.countryCode || '+34',
    marketingOptIn: profile?.marketingOptIn ?? true,
  }));

  const [tripForm, setTripForm] = useState<TripPreference>(() =>
    activeDraft?.trip || {
      travelers: 2,
      roomType: 'double',
      fixedDeparture: activeDraft?.trip?.fixedDeparture || {
        code: 'MAD26-APR',
        label: 'April 10 – 21, 2026',
        startDate: '2026-04-10',
        endDate: '2026-04-21',
      },
      addons: { preArrival: false, easter: false, azores: false },
      comments: '',
    },
  );

  const [uiError, setUiError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const isAuthenticated = Boolean(session?.user);
  const authLoading = status === 'loading';

  useEffect(() => {
    setActiveTour(tourId, tourTitle);
  }, [tourId, tourTitle, setActiveTour]);

  useEffect(() => {
    setProfileForm((prev) => ({
      ...prev,
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      countryCode: profile?.countryCode || prev.countryCode,
      marketingOptIn: profile?.marketingOptIn ?? prev.marketingOptIn,
    }));
  }, [profile?.firstName, profile?.lastName, profile?.email, profile?.phone, profile?.countryCode, profile?.marketingOptIn]);

  useEffect(() => {
    if (!activeDraft) return;
    setTripForm((prev) => ({
      ...prev,
      ...activeDraft.trip,
      addons: activeDraft.trip.addons,
    }));
  }, [activeDraft?.trip]);

  const steps = useMemo(() => [
    { id: 'profile', label: 'Profile', complete: Boolean(profileForm.firstName && profileForm.email && profileForm.phone) },
    { id: 'group', label: 'Group size', complete: Boolean(tripForm.travelers) },
    { id: 'confirm', label: 'Confirm', complete: false },
  ], [profileForm.firstName, profileForm.email, profileForm.phone, tripForm.travelers]);

  const performReservation = async () => {
    try {
      setIsSubmitting(true);
      // Keep local store for continuity
      registerProfile(profileForm);
      updateTrip(tripForm);

      const travelersCount = Number(tripForm.travelers || 0) || 1;
      const body = {
        type: 'fixed',
        tourId,
        tourTitle: tourTitle || 'Madrid to Lisbon 2026',
        travelersCount,
        extras: {
          roomType: tripForm.roomType,
          fixedDeparture: tripForm.fixedDeparture,
          addons: tripForm.addons || {},
          comments: tripForm.comments || '',
        },
      } as const;

      const created = await createOrder(body);
      const orderId = created?.order?.id || (created as any)?.id;
      if (!orderId) {
        throw new Error('Reservation created, but we could not locate it. Please open the panel from the header.');
      }

      setUiError(null);
      router.push(`/panel/orders?orderId=${encodeURIComponent(orderId)}`);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : 'Unexpected error while creating your reservation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReserveClick = () => {
    setUiError(null);
    if (authLoading) {
      return;
    }
    if (!isAuthenticated) {
      const callbackUrl = `/panel/orders`;
      signIn('google', { callbackUrl });
      return;
    }
    if (!profileForm.firstName || !profileForm.email || !profileForm.phone) {
      setUiError('Share your traveler details (name, email, phone) before confirming.');
      return;
    }
    if (!tripForm.travelers || tripForm.travelers < 1) {
      setUiError('Let us know how many travelers are joining.');
      return;
    }
    void performReservation();
  };

  const departure = activeDraft?.trip?.fixedDeparture || tripForm.fixedDeparture;
  const addons = tripForm.addons || { preArrival: false, easter: false, azores: false };

  return (
    <div className="w-full h-full px-3 py-4">
      <div className="space-y-4 max-w-5xl mx-auto">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-gray-500">Reservation workspace</p>
          <h2 className="text-2xl font-semibold text-gray-900">Book {tourTitle || 'your tour'}</h2>
          <p className="text-sm text-gray-600">Just share your main contact and how many travelers are joining. We’ll create your reservation ticket and move you into the panel to handle everything else.</p>
        </header>

        {uiError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {uiError}
          </div>
        )}

        <section className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)] items-start">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3"
          >
            <button
              type="button"
              onClick={() => setDetailsOpen(!detailsOpen)}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">Traveler details</p>
                <p className="text-xs text-gray-500">Main contact, travelers and room type for this reservation.</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className={profile ? 'text-emerald-600 font-medium' : ''}>
                  {profile ? 'Saved' : 'Draft'}
                </span>
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-[10px] ${
                    detailsOpen ? 'border-gray-300 bg-gray-50' : 'border-gray-200'
                  }`}
                >
                  {detailsOpen ? '–' : '+'}
                </span>
              </div>
            </button>

            {detailsOpen && (
              <div className="space-y-4 pt-2 border-t border-gray-100 mt-1">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={profileForm.firstName}
                    onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                    placeholder="First name"
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                  <input
                    required
                    value={profileForm.lastName}
                    onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                    placeholder="Last name"
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                  <input
                    required
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    placeholder="Email"
                    className="rounded-lg border px-3 py-2 text-sm col-span-2"
                  />
                  <div className="flex gap-2 col-span-2">
                    <select
                      value={profileForm.countryCode}
                      onChange={(e) => setProfileForm({ ...profileForm, countryCode: e.target.value })}
                      className="rounded-lg border px-2 text-sm"
                    >
                      <option value="+34">+34 ES</option>
                      <option value="+351">+351 PT</option>
                      <option value="+1">+1 US</option>
                    </select>
                    <input
                      required
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="Phone"
                      className="rounded-lg border px-3 py-2 text-sm flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm">
                    <p className="font-semibold text-gray-900">
                      Departure locked: {departure?.label || 'April 2026'}
                    </p>
                    <p className="text-xs text-gray-600">
                      {formatDate(departure?.startDate)} → {formatDate(departure?.endDate)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      If you need a different window, use Tour Creator inside the user panel.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs text-gray-500">Travelers</label>
                      <input
                        type="number"
                        min={1}
                        max={18}
                        value={tripForm.travelers}
                        onChange={(e) =>
                          setTripForm({ ...tripForm, travelers: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-gray-500">Room type</label>
                      <select
                        value={tripForm.roomType}
                        onChange={(e) =>
                          setTripForm({
                            ...tripForm,
                            roomType: e.target.value as TripPreference['roomType'],
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2 text-sm"
                      >
                        <option value="double">Double</option>
                        <option value="single">Single</option>
                        <option value="suite">Suite</option>
                      </select>
                    </div>
                  </div>
                  <textarea
                    value={tripForm.comments || ''}
                    onChange={(e) => setTripForm({ ...tripForm, comments: e.target.value })}
                    placeholder="Special requests"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    rows={2}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={profileForm.marketingOptIn ?? true}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, marketingOptIn: e.target.checked })
                      }
                    />
                    Keep me posted about similar departures
                  </label>
                  <p>You can review and edit these details again in your panel.</p>
                </div>
              </div>
            )}
          </form>

          <div className="space-y-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Generate reservation ticket</p>
                  <p className="text-xs text-gray-600">
                    We’ll ask you to sign in with Google, create your ticket and open your panel to finish traveler cards and
                    payments.
                  </p>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <p className="font-medium text-gray-800">Departure</p>
                  <p>{departure?.label}</p>
                  <p className="mt-1">
                    {tripForm.travelers} traveler(s) · {tripForm.roomType} room
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleReserveClick}
                className={`w-full rounded-lg px-4 py-3 text-sm font-semibold text-white ${
                  isSubmitting ? 'bg-emerald-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isSubmitting ? 'Preparing your panel workspace…' : 'Confirm reservation & open the panel'}
              </button>
              <p className="text-[11px] leading-relaxed text-gray-500">
                No payment is taken on this step. Your deposit is handled securely via Stripe inside the panel once you’re
                ready.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-2 text-xs text-gray-700">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">
                What is included
              </p>
              <ul className="space-y-1.5">
                <li>International transportation from Chicago, New York, Miami or Washington.</li>
                <li>Direct flight guarantee available as an optional +$400 USD per person.</li>
                <li>All local transportation during the itinerary.</li>
                <li>All breakfasts, meals, suppers and signature treats.</li>
                <li>World‑class local guides and handpicked providers.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
      {/* Legacy inline auth modal removed: authentication now handled by global Google login */}
    </div>
  );
}
