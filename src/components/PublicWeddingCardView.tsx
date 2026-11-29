import React, { useState } from 'react';
import {
  ExternalLink,
  Gift,
  Download,
  FileText,
  Lock,
  ArrowLeft,
  Calendar,
  MapPin,
  Share2,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { evaluateInvitationStudioEntitlements, resolveInvitationQrPayload } from '../utils/advancedInvitationEngine';
import { WeddingCardCanvasPreview } from './WeddingCardCanvasPreview';
import {
  exportWeddingCardAsClickablePdf,
  exportWeddingCardAsImage,
} from '../utils/weddingCardExporter';

interface PublicWeddingCardViewProps {
  cardSlug: string;
  onVisitWeddingWebsite: (weddingSlug: string) => void;
  onSwitchCardSlug: (cardSlug: string) => void;
  onOpenDashboard: () => void;
}

export const PublicWeddingCardView: React.FC<PublicWeddingCardViewProps> = ({
  cardSlug,
  onVisitWeddingWebsite,
  onSwitchCardSlug,
  onOpenDashboard,
}) => {
  const {
    weddingCards,
    cardTemplates,
    activeMembership,
    membershipPlans,
    upgradePolicy,
    getWeddingCardBySlug,
    getWeddingBySlug,
    recordCardDownload,
  } = useTenant();

  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [staticReducedMotion, setStaticReducedMotion] = useState(false);

  const card = getWeddingCardBySlug(cardSlug);
  const parentWedding = card ? getWeddingBySlug(card.weddingSlug) : null;
  const activeProfile = getCelebrationProfile(
    card?.celebrationCategory || parentWedding?.celebrationCategory
  );
  const isWeddingCategory = activeProfile.slug === 'wedding';

  const isWebsiteRestricted =
    !parentWedding ||
    parentWedding.publicationStatus === 'unpublished' ||
    parentWedding.publicationStatus === 'draft' ||
    parentWedding.publicationStatus === 'suspended' ||
    parentWedding.privacy?.visibility === 'private';

  const isCardRestricted = !card || card.status === 'draft' || card.status === 'archived';
  const hideVenuePrivacy = Boolean(parentWedding?.privacy?.hideVenue);

  if (isCardRestricted || isWebsiteRestricted || !card) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs font-semibold text-[#782F40]">
            Digital Invitation Privacy &amp; Publication Guard
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            {!card
              ? `No Digital Invitation Card Found at /card/${cardSlug}`
              : card.status === 'archived'
                ? 'This Digital Invitation Card Has Been Archived by the Host'
                : card.status === 'draft'
                  ? 'This Digital Invitation Card is Currently Saved as a Private Draft'
                  : 'This Host’s Celebration Website is Currently Private or Unpublished'}
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto leading-relaxed">
            {!card
              ? 'The invitation link you followed does not match an active published digital invitation card.'
              : 'To protect host privacy on ShagunShri, public digital invitations are only accessible when both the invitation card and celebration website are published and not archived or private.'}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {weddingCards
              .filter((c) => c.status === 'published')
              .slice(0, 4)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSwitchCardSlug(c.cardSlug)}
                  className="px-4 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                >
                  View {c.coupleNamesDisplay} — {c.cardTitle}
                </button>
              ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-5 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
            >
              Return to Invitation Card Studio →
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Evaluate branding allowance only when viewing the active tenant's own published card
  const isOwnerSessionMatch = activeMembership && parentWedding?.id;
  const entitlements = isOwnerSessionMatch
    ? evaluateInvitationStudioEntitlements(activeMembership, membershipPlans, upgradePolicy)
    : null;
  const allowBrandingRemoval = Boolean(
    card.hideShagunShriBranding && entitlements?.canRemoveBranding
  );
  const maxMultiPages = entitlements?.maxMultiPageCount || 8;
  const qrPayload = resolveInvitationQrPayload({
    card,
    hideVenuePrivacy,
  });

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsClickablePdf(card, cardTemplates, {
        allowBrandingRemoval,
        maxMultiPages,
      });
      recordCardDownload(card.id);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPng = async () => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsImage(card, 'png', cardTemplates, activePageIndex, false, {
        allowBrandingRemoval,
        maxMultiPages,
      });
      recordCardDownload(card.id);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(card.whatsAppMessage);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Top Action Bar for Web-Based Digital Wedding Invitation */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#782F40] flex items-center gap-2">
            <span>ShagunShri Digital {activeProfile.shortTag} Invitation</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-[#9C6A2C]">/card/{card.cardSlug}</span>
          </div>
          <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
            {card.coupleNamesDisplay} — {card.cardTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setStaticReducedMotion((v) => !v)}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
            title="Switch between animated and static accessibility mode"
          >
            {staticReducedMotion ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#9C6A2C]" />
                <span>Enable Motion</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Static View</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Back to Card Studio</span>
          </button>

          <button
            type="button"
            onClick={() => onVisitWeddingWebsite(card.weddingSlug)}
            className="px-5 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Gift className="w-4 h-4 text-[#E4D5C3]" />
            <span>{isWeddingCategory ? 'Explore Our Wedding Wishlist' : 'Explore Our Wishlist'}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#E4D5C3]" />
          </button>
        </div>
      </div>

      {/* Main Digital Card Display + Action Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <WeddingCardCanvasPreview
            card={card}
            customTemplates={cardTemplates}
            activePageIndex={activePageIndex}
            onPageChange={setActivePageIndex}
            isInteractiveWebCard={true}
            allowBrandingRemoval={allowBrandingRemoval}
            disableAnimations={staticReducedMotion}
            videoPreviewActive={Boolean(card.videoPreviewConfig?.enabled) && !staticReducedMotion}
            maxMultiPages={maxMultiPages}
            hideVenuePrivacy={hideVenuePrivacy}
            onVisitWeddingWebsite={onVisitWeddingWebsite}
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Direct Personalised Wedding Website Card */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <div className="text-xs font-semibold text-[#782F40]">
              Your Blessings, Our Dreams
            </div>
            <h2 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Celebrate With {card.coupleNamesDisplay}
            </h2>
            <p className="text-xs sm:text-sm text-[#262626]/80 leading-relaxed">
              {card.shagunRequestMessage}
            </p>

            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
              <div className="text-[11px] font-semibold text-[#9C6A2C]">
                Personalised Celebration Website URL
              </div>
              <a
                href={card.personalisedWebsiteUrl}
                onClick={(e) => {
                  e.preventDefault();
                  onVisitWeddingWebsite(card.weddingSlug);
                }}
                className="block font-mono text-xs font-bold text-[#782F40] underline underline-offset-4 break-all"
              >
                {card.personalisedWebsiteUrl}
              </a>
            </div>

            <button
              type="button"
              onClick={() => onVisitWeddingWebsite(card.weddingSlug)}
              className="w-full py-3 px-5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Gift className="w-4 h-4 text-[#E4D5C3]" />
              <span>{isWeddingCategory ? 'Explore Our Wedding Wishlist' : 'Explore Our Wishlist'}</span>
            </button>

            <div className="pt-3 border-t border-[#E4D5C3] space-y-2 text-xs text-[#262626]/75">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#782F40]" />
                <span>
                  {card.weddingDate} · {card.weddingTime}
                </span>
              </div>
              {!hideVenuePrivacy && (card.weddingVenue || card.city) && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>{[card.weddingVenue, card.city].filter(Boolean).join(', ')}</span>
                </div>
              )}
              {card.qrTargetMode === 'venue_map' && qrPayload.valid && !hideVenuePrivacy && (
                <a
                  href={qrPayload.resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#782F40] underline underline-offset-2 pt-1"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Open Venue Map Directions</span>
                </a>
              )}
            </div>
          </div>

          {/* Guest Download & Share Controls */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-3">
            <h3 className="font-serif-luxury text-xl font-bold text-[#262626]">
              Save or Share This Invitation Card
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadPdf}
                className="py-2.5 px-4 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5 text-[#E4D5C3]" />
                <span>Download Clickable PDF</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadPng}
                className="py-2.5 px-4 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Download High-Res PNG</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Invitation via WhatsApp</span>
            </button>
          </div>

          {/* Multi-Tenant Demonstration Switcher */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#782F40]">
              Explore Multi-Celebration Digital Invitations
            </div>
            <div className="flex flex-wrap gap-2">
              {weddingCards
                .filter((c) => c.status === 'published')
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSwitchCardSlug(c.cardSlug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      c.cardSlug === card.cardSlug
                        ? 'bg-[#782F40] text-white border-[#782F40]'
                        : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]'
                    }`}
                  >
                    {c.coupleNamesDisplay} · {c.cardTitle}
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

