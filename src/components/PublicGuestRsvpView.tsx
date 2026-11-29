import React, { useEffect, useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Users,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  PublicGuestRsvpViewPayload,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';

interface PublicGuestRsvpViewProps {
  rsvpToken: string;
  onOpenCelebration: (slug: string, isWedding: boolean) => void;
  onBackHome: () => void;
}

export const PublicGuestRsvpView: React.FC<PublicGuestRsvpViewProps> = ({
  rsvpToken,
  onOpenCelebration,
  onBackHome,
}) => {
  const { getSanitizedPublicRsvpByToken, submitPublicGuestRsvpByToken } = useTenant();

  const [loading, setLoading] = useState<boolean>(true);
  const [payload, setPayload] = useState<PublicGuestRsvpViewPayload | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<
    'attending' | 'not_attending' | 'maybe'
  >('attending');
  const [confirmedAttendees, setConfirmedAttendees] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    getSanitizedPublicRsvpByToken(rsvpToken)
      .then((res) => {
        if (cancelled) return;
        setPayload(res);
        if (res) {
          const norm = normalizeGuestRsvpForDisplay(res.currentRsvpStatus);
          setSelectedStatus(
            norm === 'not_attending' || norm === 'maybe' ? norm : 'attending'
          );
          setConfirmedAttendees(
            Math.min(
              res.maxAllowedAttendees,
              Math.max(1, res.currentConfirmedAttendees || res.maxAllowedAttendees)
            )
          );
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setPayload(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [rsvpToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload || payload.isArchivedOrUnavailable) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const requestedCount =
      selectedStatus === 'attending' ? Math.floor(Number(confirmedAttendees) || 0) : 0;

    if (
      selectedStatus === 'attending' &&
      (requestedCount < 1 || requestedCount > payload.maxAllowedAttendees)
    ) {
      setErrorMsg(
        `Please select between 1 and ${payload.maxAllowedAttendees} attendee(s) permitted on this invitation.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicGuestRsvpByToken({
        token: payload.token,
        rsvpStatus: selectedStatus,
        confirmedAttendees: requestedCount,
      });
      if (!result.success) {
        setErrorMsg(result.error || 'Could not record your RSVP response.');
        return;
      }
      if (result.payload) {
        setPayload(result.payload);
      }
      setSuccessMsg(
        selectedStatus === 'attending'
          ? `Thank you! Your RSVP for ${requestedCount} guest(s) has been confirmed.`
          : selectedStatus === 'maybe'
          ? 'Thank you! Your tentative ("Maybe") response has been shared with the host.'
          : 'Thank you for letting the family know. Your response has been recorded.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 text-center space-y-2">
          <div className="font-serif-luxury text-2xl font-bold text-[#782F40]">
            Loading Your Personal Invitation RSVP...
          </div>
          <p className="text-xs text-[#262626]/70">
            Verifying your private ShagunShri invitation token.
          </p>
        </div>
      </section>
    );
  }

  if (!payload) {
    return (
      <section className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="font-serif-luxury text-3xl font-bold text-[#262626]">
            Invitation RSVP Link Not Found
          </h1>
          <p className="text-xs sm:text-sm text-[#262626]/75 max-w-md mx-auto leading-relaxed">
            This RSVP invitation link may be invalid or no longer active. Please check the link
            shared by the host family or contact them directly.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
          >
            Return to ShagunShri Home
          </button>
        </div>
      </section>
    );
  }

  const isWeddingCategory = payload.celebrationCategoryLabel.toLowerCase().includes('wedding');

  return (
    <section className="max-w-2xl mx-auto px-4 py-10 sm:py-14 space-y-6">
      <div className="bg-white rounded-2xl border border-[#E4D5C3] shadow-sm overflow-hidden">
        {/* Top Heritage Maroon Header */}
        <div className="bg-[#782F40] text-[#FAF7F2] px-6 sm:px-8 py-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[#E4D5C3] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Personal Invitation RSVP · {payload.celebrationCategoryLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy-Protected Link</span>
            </span>
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold">
            {payload.celebrationTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#FAF7F2]/90 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#E4D5C3]" />
              <span>{payload.celebrationDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E4D5C3]" />
              <span>
                {payload.celebrationVenue === 'Private Family Venue'
                  ? `${payload.celebrationCity} (Venue shared privately)`
                  : `${payload.celebrationVenue}, ${payload.celebrationCity}`}
              </span>
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Guest Summary Card (Strictly Sanitized — Zero Phone/Email/Notes) */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#9C6A2C] font-semibold">
                Cordially Invited
              </div>
              <div className="font-serif-luxury text-2xl font-bold text-[#262626]">
                {payload.guestDisplayName}
              </div>
              {payload.assignedCeremonies.length > 0 && (
                <div className="text-xs text-[#262626]/70 mt-0.5">
                  Invited Ceremonies: <strong>{payload.assignedCeremonies.join(', ')}</strong>
                </div>
              )}
            </div>

            <div className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-center shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-[#262626]/65 font-semibold">
                Invited Seats
              </div>
              <div className="text-lg font-bold text-[#782F40] tabular-nums">
                Up to {payload.maxAllowedAttendees}
              </div>
            </div>
          </div>

          {payload.isArchivedOrUnavailable ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
              This celebration has been archived by the host and is no longer accepting RSVP updates.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#782F40] mb-2">
                  1. Will You Join the Celebration?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedStatus('attending')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selectedStatus === 'attending'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-1 ring-emerald-600'
                        : 'bg-[#FAF7F2] border-[#E4D5C3] text-[#262626] hover:border-[#782F40]/50'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Joyfully Attending</div>
                      <div className="text-[11px] opacity-75">Count me in</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedStatus('maybe')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selectedStatus === 'maybe'
                        ? 'bg-amber-50 border-amber-600 text-amber-950 ring-1 ring-amber-600'
                        : 'bg-[#FAF7F2] border-[#E4D5C3] text-[#262626] hover:border-[#782F40]/50'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Tentative / Maybe</div>
                      <div className="text-[11px] opacity-75">Will confirm soon</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedStatus('not_attending')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selectedStatus === 'not_attending'
                        ? 'bg-rose-50 border-rose-600 text-rose-950 ring-1 ring-rose-600'
                        : 'bg-[#FAF7F2] border-[#E4D5C3] text-[#262626] hover:border-[#782F40]/50'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Unable to Attend</div>
                      <div className="text-[11px] opacity-75">Sending blessings</div>
                    </div>
                  </button>
                </div>
              </div>

              {selectedStatus === 'attending' && (
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <label className="block text-xs font-bold text-[#262626]">
                    2. Number of Attendees Joining (Maximum {payload.maxAllowedAttendees})
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#782F40]" />
                      <select
                        value={confirmedAttendees}
                        onChange={(e) => setConfirmedAttendees(Number(e.target.value) || 1)}
                        className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-bold tabular-nums"
                      >
                        {Array.from(
                          { length: payload.maxAllowedAttendees },
                          (_, idx) => idx + 1
                        ).map((count) => (
                          <option key={count} value={count}>
                            {count} {count === 1 ? 'Attendee' : 'Attendees'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <span className="text-[11px] text-[#262626]/65">
                      Strictly capped at your invitation limit of {payload.maxAllowedAttendees}{' '}
                      {payload.maxAllowedAttendees === 1 ? 'person' : 'people'}.
                    </span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-medium flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving RSVP...'
                    : payload.respondedAtIso
                    ? 'Update RSVP Response'
                    : 'Confirm RSVP Response'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenCelebration(payload.celebrationSlug, isWeddingCategory)
                  }
                  className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Visit Celebration Website &amp; Wishlist</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <p className="text-[11px] text-center text-[#262626]/60">
        Powered by ShagunShri · Shagun se sapno tak · Private RSVP links never display guest phone
        numbers, emails, or other attendees.
      </p>
    </section>
  );
};

export default PublicGuestRsvpView;
