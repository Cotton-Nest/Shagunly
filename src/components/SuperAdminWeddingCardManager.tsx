import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Eye,
  ArrowUp,
  ArrowDown,
  Sparkles,
  QrCode,
  HeartHandshake,
  Trash2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  WeddingCardTemplateSpec,
  WeddingCardTemplateCategoryGroup,
  TemplateTierCategory,
  InvitationAnimationEffectId,
  buildDefaultCardFromWedding,
} from '../data/weddingCardData';
import {
  TEMPLATE_CATEGORY_GROUPS,
  INVITATION_ANIMATION_CATALOG,
  detectInvitationEntitlementConflicts,
} from '../utils/advancedInvitationEngine';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import { WeddingCardCanvasPreview } from './WeddingCardCanvasPreview';

interface SuperAdminWeddingCardManagerProps {
  adminEmail: string;
}

export const SuperAdminWeddingCardManager: React.FC<
  SuperAdminWeddingCardManagerProps
> = ({ adminEmail }) => {
  const {
    weddings,
    weddingCards,
    cardTemplates,
    membershipPlans,
    upgradePolicy,
    managedShagunMessages,
    managedQrCaptions,
    createCardTemplate,
    updateCardTemplate,
    reorderCardTemplate,
    updatePredefinedShagunMessages,
    updatePredefinedQrCaptions,
  } = useTenant();

  // Add new template form state
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] =
    useState<WeddingCardTemplateSpec['category']>('Royal & Traditional');
  const [tplCategoryGroup, setTplCategoryGroup] =
    useState<WeddingCardTemplateCategoryGroup>('traditional_indian');
  const [tplTier, setTplTier] =
    useState<WeddingCardTemplateSpec['tier']>('Included Free');
  const [tplTierCategory, setTplTierCategory] =
    useState<TemplateTierCategory>('standard');
  const [tplMinTierOrder, setTplMinTierOrder] = useState<number>(0);
  const [tplDefaultAnim, setTplDefaultAnim] =
    useState<InvitationAnimationEffectId>('soft-fade');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [tplDescription, setTplDescription] = useState('');
  const [tplThumb, setTplThumb] = useState(SHAGUNLY_IMAGES.heroWedding);
  const [tplBg, setTplBg] = useState('#5B1A28');
  const [tplSecondaryBg, setTplSecondaryBg] = useState('#47121E');
  const [tplPrimaryText, setTplPrimaryText] = useState('#FAF7F2');
  const [tplSecondaryText, setTplSecondaryText] = useState('#E4D5C3');
  const [tplGold, setTplGold] = useState('#D4AF37');
  const [tplBorder, setTplBorder] =
    useState<WeddingCardTemplateSpec['borderStyle']>('mughlai-arch');
  const [tplOrnament, setTplOrnament] =
    useState<WeddingCardTemplateSpec['ornamentStyle']>('royal-kalash');

  // Edit existing template state
  const [editingTemplate, setEditingTemplate] =
    useState<WeddingCardTemplateSpec | null>(null);

  // Preview template modal state
  const [previewTemplate, setPreviewTemplate] =
    useState<WeddingCardTemplateSpec | null>(null);

  // Predefined Shagun message form state
  const [newShagunLabel, setNewShagunLabel] = useState('');
  const [newShagunLang, setNewShagunLang] = useState<'en' | 'hi'>('en');
  const [newShagunText, setNewShagunText] = useState('');

  // Predefined QR caption form state
  const [newQrCaption, setNewQrCaption] = useState('');

  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 4000);
  };

  // Aggregated Analytics across all Wedding Cards
  const totalCardsCreated = weddingCards.length;
  const totalCardDownloads = weddingCards.reduce(
    (sum, c) => sum + (c.downloadsCount || 0),
    0
  );
  const totalInvitationVisits = weddingCards.reduce(
    (sum, c) => sum + (c.invitationVisitsCount || 0),
    0
  );
  const sortedByPopularity = [...cardTemplates].sort(
    (a, b) => b.popularityCount - a.popularityCount
  );
  const mostPopularTemplate = sortedByPopularity[0];

  const handleAddTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = tplName.trim();
    if (!cleanName) return;
    const id = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const newTpl: WeddingCardTemplateSpec = {
      id: `${id}-${Date.now().toString(36).slice(-3)}`,
      name: cleanName,
      category: tplCategory,
      templateCategoryGroup: tplCategoryGroup,
      tier: tplTier,
      tierCategory: tplTierCategory,
      minTierOrder: tplMinTierOrder,
      templateVersion: 1,
      defaultAnimationEffect: tplDefaultAnim,
      isEnabled: true,
      orderIndex: cardTemplates.length + 1,
      popularityCount: 1,
      description:
        tplDescription.trim() ||
        `Custom ${tplCategory} Indian celebration card template crafted for ShagunShri.`,
      thumbnailUrl: tplThumb || SHAGUNLY_IMAGES.heroWedding,
      backgroundColor: tplBg,
      secondaryBgColor: tplSecondaryBg,
      primaryTextColor: tplPrimaryText,
      secondaryTextColor: tplSecondaryText,
      accentGoldColor: tplGold,
      urlTextColor: tplPrimaryText,
      fontStyle: 'cormorant-serif',
      ornamentStyle: tplOrnament,
      borderStyle: tplBorder,
      layoutVariant: 'regal-arch-center',
    };

    createCardTemplate(newTpl, adminEmail);
    setTplName('');
    setTplDescription('');
    notify(`Created new invitation card template "${newTpl.name}" (v1)!`);
  };

  const handleSaveEditedTemplate = () => {
    if (!editingTemplate) return;
    const bumped = {
      ...editingTemplate,
      templateVersion: (editingTemplate.templateVersion || 1) + 1,
    };
    updateCardTemplate(editingTemplate.id, bumped, adminEmail);
    notify(
      `Saved updates to "${editingTemplate.name}" (v${bumped.templateVersion}). Existing cards previously published by hosts retain full retroactive compatibility.`
    );
    setEditingTemplate(null);
  };

  const handleAddShagunMessage = () => {
    if (!newShagunLabel.trim() || !newShagunText.trim()) return;
    const next = [
      ...managedShagunMessages,
      {
        id: `option-custom-${Date.now().toString(36)}`,
        label: newShagunLabel.trim(),
        language: newShagunLang,
        message: newShagunText.trim(),
      },
    ];
    updatePredefinedShagunMessages(next, adminEmail);
    setNewShagunLabel('');
    setNewShagunText('');
    notify('Added new predefined polite shagun request message!');
  };

  const handleAddQrCaption = () => {
    const clean = newQrCaption.trim();
    if (!clean || managedQrCaptions.includes(clean)) return;
    updatePredefinedQrCaptions([...managedQrCaptions, clean], adminEmail);
    setNewQrCaption('');
    notify(`Added predefined QR code caption "${clean}".`);
  };

  const handleRemoveQrCaption = (captionToRemove: string) => {
    if (managedQrCaptions.length <= 2) return;
    updatePredefinedQrCaptions(
      managedQrCaptions.filter((c) => c !== captionToRemove),
      adminEmail
    );
    notify(`Removed QR code caption "${captionToRemove}".`);
  };

  const orderedTemplates = [...cardTemplates].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
  const filteredTemplates =
    groupFilter === 'all'
      ? orderedTemplates
      : orderedTemplates.filter((t) => t.templateCategoryGroup === groupFilter);
  const conflictNotes = detectInvitationEntitlementConflicts(membershipPlans, upgradePolicy);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#782F40] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#9C6A2C]" />
            <span>Super Admin Governance · Phase 8 Invitation &amp; Digital Card Studio</span>
          </div>
          <h2 className="font-serif text-3xl text-[#1F1A1C] mt-1">
            Invitation Card &amp; Template Management
          </h2>
          <p className="text-xs text-[#6E6366] mt-1">
            Manage all {orderedTemplates.length} invitation templates, collection groups,
            membership unlock tiers, default animations, and polite Shagun/QR presets.
          </p>
        </div>
      </div>

      {statusNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          {statusNotice}
        </div>
      )}

      {/* 1. Analytics & Popularity KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[#6E6366]">Total Wedding Cards Created</div>
          <div className="font-serif text-3xl font-bold text-[#782F40] tabular-nums">
            {totalCardsCreated} Cards
          </div>
          <div className="text-[11px] text-[#6E6366]">
            Across {weddings.length} active couple tenants
          </div>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[#6E6366]">Total Card Downloads</div>
          <div className="font-serif text-3xl font-bold text-[#1F1A1C] tabular-nums">
            {totalCardDownloads} Downloads
          </div>
          <div className="text-[11px] text-[#6E6366]">
            PNG, JPG, Clickable PDF &amp; Printable A4/A5
          </div>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[#6E6366]">Web Invitation Link Visits</div>
          <div className="font-serif text-3xl font-bold text-[#1F1A1C] tabular-nums">
            {totalInvitationVisits} Visits
          </div>
          <div className="text-[11px] text-[#6E6366]">
            Public /card/:cardSlug web invitations
          </div>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[#6E6366]">Most Popular Template</div>
          <div className="font-serif text-2xl font-bold text-[#782F40] truncate">
            {mostPopularTemplate?.name || 'Royal Heritage'}
          </div>
          <div className="text-[11px] text-[#9C6A2C] font-semibold tabular-nums">
            {mostPopularTemplate?.popularityCount || 342} host selections · {orderedTemplates.length} Templates
          </div>
        </div>
      </div>

      {/* Membership Entitlement Conflict & Alignment Audit */}
      <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#782F40]">
          <ShieldCheck className="w-4 h-4" />
          <h3 className="font-serif text-lg font-bold text-[#1F1A1C]">
            Phase 8 Membership Entitlement &amp; Pricing Alignment Audit
          </h3>
        </div>
        <p className="text-xs text-[#6E6366]">
          All 7 approved membership plans (Shubh Free Preview through Shahi ₹5,999) and ₹149/₹199/₹299/₹999
          add-ons remain strictly preserved. Transparent reconciliation notes:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {conflictNotes.map((note) => (
            <div
              key={note.code}
              className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1 text-xs"
            >
              <div className="font-bold text-[#782F40] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#9C6A2C] shrink-0" />
                <span>{note.code}</span>
              </div>
              <div className="text-[11px] text-[#1F1A1C]/80">{note.approvedValueSummary}</div>
              <div className="text-[11px] text-emerald-900 font-medium pt-1">
                Resolution: {note.resolutionApplied}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. All Available Wedding Card Templates Catalog */}
      <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl text-[#1F1A1C]">
              Invitation Card Templates Catalog ({filteredTemplates.length} of {orderedTemplates.length} Templates)
            </h3>
            <p className="text-xs text-[#6E6366]">
              Disabling or updating templates increments version metadata cleanly without breaking
              previously saved or published cards.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_CATEGORY_GROUPS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setGroupFilter(grp.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  groupFilter === grp.id
                    ? 'bg-[#782F40] text-white'
                    : 'bg-[#FAF7F2] text-[#1F1A1C] border border-[#D8CFC0]'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DDD0] text-[#6E6366]">
                <th className="py-3 px-3">Order</th>
                <th className="py-3 px-3">Template &amp; Version</th>
                <th className="py-3 px-3">Collection / Category</th>
                <th className="py-3 px-3">Tier &amp; Min Plan</th>
                <th className="py-3 px-3">Default Animation</th>
                <th className="py-3 px-3 text-right">Popularity</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {filteredTemplates.map((tpl, idx) => (
                <tr key={tpl.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-3 px-3 tabular-nums">
                    <div className="flex items-center gap-1">
                      <span className="font-mono font-bold">#{tpl.orderIndex}</span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderCardTemplate(tpl.id, 'up', adminEmail)}
                        className="p-1 rounded hover:bg-[#E5DDD0]/50 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filteredTemplates.length - 1}
                        onClick={() => reorderCardTemplate(tpl.id, 'down', adminEmail)}
                        className="p-1 rounded hover:bg-[#E5DDD0]/50 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg border shrink-0 flex items-center justify-center font-serif font-bold text-xs"
                        style={{
                          backgroundColor: tpl.backgroundColor,
                          color: tpl.primaryTextColor,
                          borderColor: tpl.accentGoldColor,
                        }}
                      >
                        {tpl.name.slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-bold text-[#1F1A1C] flex items-center gap-1.5">
                          <span>{tpl.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 bg-[#FAF7F2] border border-[#E5DDD0] rounded text-[#6E6366]">
                            v{tpl.templateVersion || 1}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6E6366] max-w-xs truncate">
                          {tpl.description}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3 font-medium text-[#1F1A1C]">
                    <div>{tpl.category}</div>
                    <div className="text-[10px] text-[#9C6A2C]">
                      {tpl.templateCategoryGroup || 'traditional_indian'}
                    </div>
                  </td>

                  <td className="py-3 px-3 space-y-1">
                    <select
                      value={tpl.tierCategory || 'standard'}
                      onChange={(e) => {
                        const tc = e.target.value as TemplateTierCategory;
                        updateCardTemplate(
                          tpl.id,
                          {
                            tierCategory: tc,
                            tier: tc === 'exclusive' ? 'Future Premium Preview' : 'Included Free',
                          },
                          adminEmail
                        );
                      }}
                      className="w-full px-2 py-1 rounded border border-[#D8CFC0] bg-[#FAF7F2] text-[11px] font-medium"
                    >
                      <option value="standard">Standard</option>
                      <option value="premium">Premium</option>
                      <option value="exclusive">Exclusive (Shahi / ₹149)</option>
                    </select>
                    <select
                      value={tpl.minTierOrder ?? 0}
                      onChange={(e) =>
                        updateCardTemplate(
                          tpl.id,
                          { minTierOrder: Number(e.target.value) },
                          adminEmail
                        )
                      }
                      className="w-full px-2 py-1 rounded border border-[#D8CFC0] bg-white text-[11px]"
                    >
                      <option value={0}>Shubh+ (Tier 0)</option>
                      <option value={1}>Samriddhi+ (Tier 1)</option>
                      <option value={2}>Saubhagya+ (Tier 2)</option>
                      <option value={3}>Utsav+ (Tier 3)</option>
                      <option value={4}>Maharaja+ (Tier 4)</option>
                      <option value={5}>Rajsi+ (Tier 5)</option>
                      <option value={6}>Shahi (Tier 6)</option>
                    </select>
                  </td>

                  <td className="py-3 px-3">
                    <select
                      value={tpl.defaultAnimationEffect || 'soft-fade'}
                      onChange={(e) =>
                        updateCardTemplate(
                          tpl.id,
                          { defaultAnimationEffect: e.target.value as InvitationAnimationEffectId },
                          adminEmail
                        )
                      }
                      className="px-2 py-1 rounded border border-[#D8CFC0] bg-white text-[11px]"
                    >
                      {INVITATION_ANIMATION_CATALOG.map((anim) => (
                        <option key={anim.id} value={anim.id}>
                          {anim.label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                    {tpl.popularityCount} cards
                  </td>

                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold ${
                        tpl.isEnabled ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {tpl.isEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(tpl)}
                        className="px-2.5 py-1 rounded bg-[#FAF7F2] hover:bg-[#E5DDD0] border border-[#D8CFC0] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3 text-[#782F40]" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingTemplate({ ...tpl })}
                        className="px-2.5 py-1 rounded bg-[#FAF7F2] hover:bg-[#E5DDD0] border border-[#D8CFC0] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3 text-[#782F40]" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updateCardTemplate(
                            tpl.id,
                            { isEnabled: !tpl.isEnabled },
                            adminEmail
                          )
                        }
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                          tpl.isEnabled
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {tpl.isEnabled ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Edit Template Modal / Drawer */}
      {editingTemplate && (
        <div className="bg-white border-2 border-[#782F40] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F1A1C]">
              Edit Template: {editingTemplate.name}
            </h3>
            <button
              type="button"
              onClick={() => setEditingTemplate(null)}
              className="text-xs font-semibold text-[#6E6366] cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium mb-1">Template Name</label>
              <input
                type="text"
                value={editingTemplate.name}
                onChange={(e) =>
                  setEditingTemplate({ ...editingTemplate, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0]"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Category</label>
              <select
                value={editingTemplate.category}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    category: e.target.value as WeddingCardTemplateSpec['category'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0] bg-white"
              >
                <option value="Royal & Traditional">Royal &amp; Traditional</option>
                <option value="Minimal & Editorial">Minimal &amp; Editorial</option>
                <option value="Floral & Pastel">Floral &amp; Pastel</option>
                <option value="Heritage & Festive">Heritage &amp; Festive</option>
              </select>
            </div>

            <div>
              <label className="block font-medium mb-1">Thumbnail Image URL</label>
              <input
                type="text"
                value={editingTemplate.thumbnailUrl}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    thumbnailUrl: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0]"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Background Colour</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={editingTemplate.backgroundColor}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      backgroundColor: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded border border-[#D8CFC0]"
                />
                <span className="font-mono">{editingTemplate.backgroundColor}</span>
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">Primary Text Colour</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={editingTemplate.primaryTextColor}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      primaryTextColor: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded border border-[#D8CFC0]"
                />
                <span className="font-mono">{editingTemplate.primaryTextColor}</span>
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">Gold Accent Colour</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={editingTemplate.accentGoldColor}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      accentGoldColor: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded border border-[#D8CFC0]"
                />
                <span className="font-mono">{editingTemplate.accentGoldColor}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <input
              type="text"
              value={editingTemplate.description}
              onChange={(e) =>
                setEditingTemplate({
                  ...editingTemplate,
                  description: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0] text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTemplate(null)}
              className="px-4 py-2 rounded-lg border border-[#D8CFC0] text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEditedTemplate}
              className="px-5 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
            >
              Save Template Changes
            </button>
          </div>
        </div>
      )}

      {/* 4. Add New Wedding Card Template Form */}
      <form
        onSubmit={handleAddTemplate}
        className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4"
      >
        <h3 className="font-serif text-xl text-[#1F1A1C]">
          Add New Wedding Card Template
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Template Name</label>
            <input
              type="text"
              required
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="e.g. Udaipur Lotus Courtyard"
              className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Collection Group</label>
            <select
              value={tplCategoryGroup}
              onChange={(e) =>
                setTplCategoryGroup(
                  e.target.value as WeddingCardTemplateCategoryGroup
                )
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
            >
              {TEMPLATE_CATEGORY_GROUPS.filter((g) => g.id !== 'all').map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium mb-1">Tier Category &amp; Min Plan</label>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={tplTierCategory}
                onChange={(e) => {
                  const tc = e.target.value as TemplateTierCategory;
                  setTplTierCategory(tc);
                  setTplTier(tc === 'exclusive' ? 'Future Premium Preview' : 'Included Free');
                }}
                className="px-2 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
              >
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
                <option value="exclusive">Exclusive</option>
              </select>
              <select
                value={tplMinTierOrder}
                onChange={(e) => setTplMinTierOrder(Number(e.target.value))}
                className="px-2 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
              >
                <option value={0}>Shubh (0)</option>
                <option value={1}>Samriddhi (1)</option>
                <option value={2}>Saubhagya (2)</option>
                <option value={3}>Utsav (3)</option>
                <option value={4}>Maharaja (4)</option>
                <option value={5}>Rajsi (5)</option>
                <option value={6}>Shahi (6)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Default Animation &amp; Thumb</label>
            <select
              value={tplDefaultAnim}
              onChange={(e) => setTplDefaultAnim(e.target.value as InvitationAnimationEffectId)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
            >
              {INVITATION_ANIMATION_CATALOG.map((anim) => (
                <option key={anim.id} value={anim.id}>
                  {anim.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Background</label>
            <input
              type="color"
              value={tplBg}
              onChange={(e) => setTplBg(e.target.value)}
              className="w-full h-9 rounded border border-[#D8CFC0] cursor-pointer"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Primary Text</label>
            <input
              type="color"
              value={tplPrimaryText}
              onChange={(e) => setTplPrimaryText(e.target.value)}
              className="w-full h-9 rounded border border-[#D8CFC0] cursor-pointer"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Gold Accent</label>
            <input
              type="color"
              value={tplGold}
              onChange={(e) => setTplGold(e.target.value)}
              className="w-full h-9 rounded border border-[#D8CFC0] cursor-pointer"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Border Geometry</label>
            <select
              value={tplBorder}
              onChange={(e) =>
                setTplBorder(
                  e.target.value as WeddingCardTemplateSpec['borderStyle']
                )
              }
              className="w-full px-2.5 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
            >
              <option value="mughlai-arch">Mughlai Arch</option>
              <option value="double-hairline">Double Hairline</option>
              <option value="floral-corner">Floral Corner</option>
              <option value="mandala-corner">Mandala Corner</option>
              <option value="palace-pillars">Palace Pillars</option>
              <option value="traditional-festive">Traditional Festive</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Ornament Motif</label>
            <select
              value={tplOrnament}
              onChange={(e) =>
                setTplOrnament(
                  e.target.value as WeddingCardTemplateSpec['ornamentStyle']
                )
              }
              className="w-full px-2.5 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2]"
            >
              <option value="royal-kalash">Royal Kalash</option>
              <option value="palace-jharokha">Palace Jharokha</option>
              <option value="celestial-mandala">Celestial Mandala</option>
              <option value="floral-garland">Floral Garland</option>
              <option value="festive-toran">Festive Toran</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={tplDescription}
            onChange={(e) => setTplDescription(e.target.value)}
            placeholder="Brief editorial description of template layout and motifs..."
            className="flex-1 px-3 py-2 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2] text-xs"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Template to Catalog</span>
          </button>
        </div>
      </form>

      {/* 5. Manage Predefined Polite Shagun Messages & QR Code Captions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Predefined Polite Shagun Messages */}
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#782F40]" />
            <h3 className="font-serif text-xl text-[#1F1A1C]">
              Manage Predefined Polite Shagun Messages
            </h3>
          </div>
          <p className="text-xs text-[#6E6366]">
            Option 2 is selected as the default suggested message for &ldquo;Your Blessings, Our
            Dreams&rdquo;.
          </p>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {managedShagunMessages.map((msg) => (
              <div
                key={msg.id}
                className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1 text-xs"
              >
                <div className="flex items-center justify-between font-bold text-[#782F40]">
                  <span>{msg.label}</span>
                  <span className="uppercase text-[10px] text-[#9C6A2C]">
                    {msg.language}
                  </span>
                </div>
                {msg.id !== 'option-7' && (
                  <textarea
                    rows={2}
                    value={msg.message}
                    onChange={(e) => {
                      const val = e.target.value;
                      updatePredefinedShagunMessages(
                        managedShagunMessages.map((m) =>
                          m.id === msg.id ? { ...m, message: val } : m
                        ),
                        adminEmail
                      );
                    }}
                    className="w-full p-2 rounded border border-[#D8CFC0] bg-white text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5DDD0] space-y-2 text-xs">
            <div className="font-semibold text-[#1F1A1C]">
              + Add Predefined Polite Shagun Message
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newShagunLabel}
                onChange={(e) => setNewShagunLabel(e.target.value)}
                placeholder="Label (e.g. Option 8 — Poetic)"
                className="col-span-2 px-2.5 py-1.5 rounded border border-[#D8CFC0]"
              />
              <select
                value={newShagunLang}
                onChange={(e) => setNewShagunLang(e.target.value as 'en' | 'hi')}
                className="px-2 py-1.5 rounded border border-[#D8CFC0] bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिंदी)</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={newShagunText}
              onChange={(e) => setNewShagunText(e.target.value)}
              placeholder="Polite, non-obligatory shagun blessing wording..."
              className="w-full p-2 rounded border border-[#D8CFC0]"
            />
            <button
              type="button"
              onClick={handleAddShagunMessage}
              className="px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
            >
              Add Shagun Message Option
            </button>
          </div>
        </div>

        {/* Predefined QR Code Captions */}
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#782F40]" />
            <h3 className="font-serif text-xl text-[#1F1A1C]">
              Manage Predefined QR Code Captions
            </h3>
          </div>
          <p className="text-xs text-[#6E6366]">
            Captions offered to couples for their scannable wedding website QR code section.
          </p>

          <div className="space-y-2">
            {managedQrCaptions.map((cap) => (
              <div
                key={cap}
                className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-[#1F1A1C]">{cap}</span>
                {managedQrCaptions.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQrCaption(cap)}
                    className="p-1 rounded hover:bg-red-50 text-red-700 cursor-pointer"
                    title="Remove Caption"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5DDD0] flex items-center gap-2">
            <input
              type="text"
              value={newQrCaption}
              onChange={(e) => setNewQrCaption(e.target.value)}
              placeholder="Add new QR code caption preset..."
              className="flex-1 px-3 py-2 rounded-lg border border-[#D8CFC0] text-xs"
            />
            <button
              type="button"
              onClick={handleAddQrCaption}
              className="px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
            >
              + Add Caption
            </button>
          </div>
        </div>
      </div>

      {/* Template Live Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-xl w-full my-auto space-y-3">
            <div className="bg-white rounded-xl px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#782F40]">
                Super Admin Template Preview: {previewTemplate.name} ({previewTemplate.category})
              </span>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="px-3 py-1 rounded bg-[#FAF7F2] border border-[#D8CFC0] text-xs font-semibold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
            <WeddingCardCanvasPreview
              card={buildDefaultCardFromWedding(
                weddings[0],
                previewTemplate.id,
                `${previewTemplate.name} Preview`
              )}
              customTemplates={cardTemplates}
            />
          </div>
        </div>
      )}
    </div>
  );
};
