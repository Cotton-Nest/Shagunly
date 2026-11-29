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
  Copy,
  MessageCircle,
  Globe,
  Clock,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  PublicGuestRsvpViewPayload,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';
import { buildGuestSpecificRsvpUrl } from '../utils/phase3QuotaEngine';
import {
  type SupportedLanguageCode,
  buildManualWhatsAppShareUrl,
  computeCelebrationCountdownState,
  tLabel,
} from '../utils/phase5EngagementEngine';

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
  const { getSanitizedPublicRsvpByToken, submitPublicGuestRsvpByToken, platformSettings } =
    useTenant();

  const [loading, setLoading] = useState<boolean>(true);
  const [payload, setPayload] = useState<PublicGuestRsvpViewPayload | null>(null);
  const [lang, setLang] = useState<SupportedLanguageCode>('en');
  const [selectedStatus, setSelectedStatus] = useState<
    'attending' | 'not_attending' | 'maybe'
  >('attending');
  const [confirmedAttendees, setConfirmedAttendees] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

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
          setLang(res.defaultLanguage === 'hi' ? 'hi' : 'en');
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
    if (!payload || payload.isArchivedOrUnavailable || payload.isPostCelebrationRsvpClosed) {
      return;
    }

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
          ? lang === 'hi'
            ? `धन्यवाद! ${requestedCount} सदस्य(ओं) के लिए आपकी उपस्थिति (RSVP) दर्ज हो गई है।`
            : `Thank you! Your RSVP for ${requestedCount} guest(s) has been confirmed.`
          : selectedStatus === 'maybe'
          ? lang === 'hi'
            ? 'धन्यवाद! आपकी संभावित उपस्थिति मेजबान परिवार के साथ साझा कर दी गई है।'
            : 'Thank you! Your tentative ("Maybe") response has been shared with the host.'
          : lang === 'hi'
          ? 'सूचित करने के लिए धन्यवाद। आपका संदेश दर्ज कर लिया गया है।'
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
  const personalRsvpUrl = buildGuestSpecificRsvpUrl(payload.token);
  const canSwitchLang =
    platformSettings.multilingualSupportEnabled !== false &&
    payload.allowGuestLanguageSwitch !== false;

  const countdown = computeCelebrationCountdownState({
    weddingDateDisplay: payload.celebrationDate,
    timezone: payload.countdownTimezone || 'Asia/Kolkata',
    coupleNames: payload.celebrationTitle,
  });

  const shareText =
    lang === 'hi'
      ? `नमस्ते! ${payload.celebrationTitle} (${payload.celebrationDate}, ${payload.celebrationCity}) के लिए ${payload.guestDisplayName} का निजी निमंत्रण एवं RSVP लिंक: ${personalRsvpUrl}`
      : `Personal invitation & RSVP link for ${payload.guestDisplayName} — ${payload.celebrationTitle} (${payload.celebrationDate}, ${payload.celebrationCity}): ${personalRsvpUrl}`;

  const whatsAppHref = buildManualWhatsAppShareUrl({ messageText: shareText });

  const handleCopyPersonalLink = async () => {
    try {
      await navigator.clipboard.writeText(personalRsvpUrl);
      setCopiedNotice(
        lang === 'hi' ? 'निजी RSVP लिंक कॉपी हो गया!' : 'Personal RSVP link copied!'
      );
      setTimeout(() => setCopiedNotice(null), 2500);
    } catch {
      setCopiedNotice(personalRsvpUrl);
    }
  };

  return (
    <section className="max-w-2xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <div className="bg-white rounded-2xl border border-[#E4D5C3] shadow-sm overflow-hidden">
        {/* Top Heritage Maroon Header */}
        <div className="bg-[#782F40] text-[#FAF7F2] px-6 sm:px-8 py-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[#E4D5C3] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Personal Invitation RSVP · {payload.celebrationCategoryLabel}</span>
            </span>

            <div className="flex items-center gap-2">
              {canSwitchLang && (
                <div className="inline-flex items-center rounded-lg bg-black/25 border border-white/15 p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      lang === 'en' ? 'bg-[#FAF7F2] text-[#782F40]' : 'text-[#FAF7F2]/80'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('hi')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      lang === 'hi' ? 'bg-[#FAF7F2] text-[#782F40]' : 'text-[#FAF7F2]/80'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              )}
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Privacy-Protected</span>
              </span>
            </div>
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
            {countdown.phase === 'upcoming' && (
              <span className="inline-flex items-center gap-1 text-[#E4D5C3] font-semibold tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {countdown.days} {tLabel(lang, 'countdown_days')} · {countdown.hours}{' '}
                  {tLabel(lang, 'countdown_hours')}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Guest Summary Card (Strictly Sanitized — Zero Phone/Email/Notes/Other Guests) */}
          <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#9C6A2C] font-semibold">
                  {tLabel(lang, 'rsvp_cordially_invited')}
                </div>
                <div className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                  {payload.guestDisplayName}
                </div>
              </div>

              <div className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-center shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-[#262626]/65 font-semibold">
                  {tLabel(lang, 'rsvp_invited_seats')}
                </div>
                <div className="text-lg font-bold text-[#782F40] tabular-nums">
                  {lang === 'hi'
                    ? `अधिकतम ${payload.maxAllowedAttendees}`
                    : `Up to ${payload.maxAllowedAttendees}`}
                </div>
              </div>
            </div>

            {payload.personalizedInvitationMessage && (
              <p className="text-xs sm:text-sm text-[#262626]/80 italic border-l-2 border-[#782F40]/40 pl-3 leading-relaxed">
                &ldquo;{payload.personalizedInvitationMessage}&rdquo;
              </p>
            )}

            {/* Strictly Filtered Assigned Ceremonies Only */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                {tLabel(lang, 'rsvp_invited_ceremonies')} ({payload.assignedCeremonies.length})
              </div>
              {payload.assignedCeremonyDetails &&
              payload.assignedCeremonyDetails.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {payload.assignedCeremonyDetails.map((cer) => (
                    <div
                      key={cer.title}
                      className="p-3 rounded-lg bg-white border border-[#E4D5C3] space-y-1"
                    >
                      <div className="text-xs font-bold text-[#262626]">{cer.title}</div>
                      <div className="text-[11px] text-[#262626]/70">
                        {cer.date} · {cer.time}
                      </div>
                      <div className="text-[11px] text-[#782F40] font-medium">
                        {cer.venue}
                        {cer.dressCode ? ` · Dress: ${cer.dressCode}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#262626]/80 font-medium">
                  {payload.assignedCeremonies.join(' · ')}
                </div>
              )}
            </div>

            {/* Personal Invitation WhatsApp Share & Copy-Link Bar */}
            <div className="pt-2 border-t border-[#E4D5C3]/70 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{tLabel(lang, 'rsvp_share_whatsapp_btn')}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyPersonalLink}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#E4D5C3]/30 border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>{tLabel(lang, 'rsvp_copy_link_btn')}</span>
                </button>
              </div>
              {copiedNotice && (
                <span className="text-[11px] font-semibold text-emerald-800">
                  {copiedNotice}
                </span>
              )}
            </div>
          </div>

          {payload.isArchivedOrUnavailable ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
              This celebration has been archived by the host and is no longer accepting RSVP updates.
            </div>
          ) : payload.isPostCelebrationRsvpClosed ? (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626] space-y-2">
              <div className="font-bold text-[#782F40]">
                {tLabel(lang, 'post_celebration_rsvp_closed')}
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenCelebration(payload.celebrationSlug, isWeddingCategory)
                }
                className="px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{tLabel(lang, 'rsvp_visit_website_btn')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#782F40] mb-2">
                  {tLabel(lang, 'rsvp_question_join')}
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
                      <div className="text-xs font-bold">
                        {tLabel(lang, 'rsvp_attending')}
                      </div>
                      <div className="text-[11px] opacity-75">
                        {lang === 'hi' ? 'हम पधार रहे हैं' : 'Count me in'}
                      </div>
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
                      <div className="text-xs font-bold">{tLabel(lang, 'rsvp_maybe')}</div>
                      <div className="text-[11px] opacity-75">
                        {lang === 'hi' ? 'शीघ्र पुष्टि करेंगे' : 'Will confirm soon'}
                      </div>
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
                      <div className="text-xs font-bold">
                        {tLabel(lang, 'rsvp_not_attending')}
                      </div>
                      <div className="text-[11px] opacity-75">
                        {lang === 'hi' ? 'हार्दिक शुभकामनाएं' : 'Sending blessings'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {selectedStatus === 'attending' && (
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <label className="block text-xs font-bold text-[#262626]">
                    {tLabel(lang, 'rsvp_attendee_count_label')} (Max {payload.maxAllowedAttendees})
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
                    ? tLabel(lang, 'rsvp_update_btn')
                    : tLabel(lang, 'rsvp_confirm_btn')}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenCelebration(payload.celebrationSlug, isWeddingCategory)
                  }
                  className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{tLabel(lang, 'rsvp_visit_website_btn')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <p className="text-[11px] text-center text-[#262626]/60">
        {tLabel(lang, 'privacy_no_contact_exposed')}
      </p>
    </section>
  );
};

export default PublicGuestRsvpView;
