'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, TrendingUp, Layers, CheckCircle2, ArrowRight, Sparkles, Filter, ExternalLink } from 'lucide-react';
import { SlideScene } from './motion/MotionSystem';

export interface IndustryItem {
  id: string;
  category: 'logistics' | 'real-estate' | 'd2c' | 'apps-tech' | 'b2b-industrial' | 'local-services';
  categoryLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  extendedSummary: string;
  platforms: string[];
  metrics: { label: string; value: string; hint?: string }[];
  deliverables: string[];
  clientExamples: string[];
  icon: string;
}

const industriesList: IndustryItem[] = [
  {
    id: 'logistics',
    category: 'logistics',
    categoryLabel: 'Logistics & Freight',
    title: 'Logistics & Freight Command Center',
    subtitle: '9 Logistics, Air Cargo & Courier Clients Scaled',
    badge: 'B2B & B2C LEAD GEN',
    icon: '🚚',
    description: 'High-intent Google Search capture, cold-chain compliance ads, and WhatsApp pickup funnels for freight forwarders and courier operators.',
    extendedSummary: 'Optimizing acquisition cost and search query quality for 9 logistics clients covering FCL/LCL commercial freight, pharma cold-chain transport, time-critical China–India air imports, and international door-to-door courier dispatches.',
    platforms: ['Google Search Ads', 'Meta Lead Gen', 'WhatsApp Click-to-Chat', 'Negative Query Pruning'],
    metrics: [
      { label: 'Active Portfolio', value: '9 Brands', hint: 'Freight & Courier' },
      { label: 'Gujju Express CPA', value: '₹35.92', hint: '727 WhatsApp conv' },
      { label: 'ZoomCaargo CTR', value: '11.39%', hint: 'China–India Air Freight' },
    ],
    deliverables: [
      'Exact-match Google Search architecture segmented by route, cargo type, and FCL/LCL load',
      'Aggressive negative keyword pruning to block retail parcel tracking waste',
      'Bilingual Meta & Click-to-WhatsApp rate-card funnels for international courier pickups',
      'GDPR/GDP compliance ad copy & call extensions for B2B cold-chain pharma transport',
      'GA4 form submission and click-to-call conversion tracking',
    ],
    clientExamples: ['Gujju Express Logistics', 'Pannest', 'WE3SCS', 'ZoomCaargo', 'Skyhorse', 'Parcel Solution', 'Bhavani Courier', 'JDIC', 'SOBO Logistics'],
  },
  {
    id: 'real-estate',
    category: 'real-estate',
    categoryLabel: 'Real Estate',
    title: 'Luxury & Residential Real Estate Engine',
    subtitle: '2 High-Net-Worth & Residential Property Clients',
    badge: 'SITE-VISIT FUNNELS',
    icon: '🏙️',
    description: 'Multi-crore property acquisition, Google Ads suspension recovery, architectural walkthrough Reels, and budget-qualified site-visit funnels.',
    extendedSummary: 'Restored compliance and scaled qualified buyer site visits across luxury Mumbai residences and metro developments. Replaced generic brochure leads with two-step budget qualification forms and sub-5 minute CRM alerts.',
    platforms: ['Meta Instant Forms', 'Google Search Ads', 'Google Demand Gen', 'CRM Webhooks'],
    metrics: [
      { label: 'Bellissima Show-Up', value: '14% → 48%', hint: 'CPL ₹802 (-40.6%)' },
      { label: 'Kaizen Show-Up', value: '12% → 36%', hint: 'CPL ₹624 (-45.7%)' },
      { label: 'Qualified Buyers', value: '208', hint: 'Across both campaigns' },
    ],
    deliverables: [
      'Google Ads account suspension recovery & Advertiser Verification compliance',
      'Affluent pincode geo-fencing and two-step budget qualification lead forms',
      'Architectural sample-residence walkthrough Reels vs 3D render testing',
      'Google Demand Gen & Exact-Match Search with rental/affordable negative exclusions',
      'Instant WhatsApp & CRM webhook dispatch for sub-5 minute sales callbacks',
    ],
    clientExamples: ['Bellissima by Excel', 'Kaizen Realty'],
  },
  {
    id: 'd2c',
    category: 'd2c',
    categoryLabel: 'D2C & Jewellery',
    title: 'D2C, Gifting & Jewellery Scaling',
    subtitle: '3 Shopify E-Commerce & 925 Silver Jewellery Clients',
    badge: 'ROAS & CAPI SCALE',
    icon: '💎',
    description: 'Server-side Shopify CAPI deduplication, Advantage+ Catalogue ads, and scroll-stopping Reels for 925 silver jewellery, gifting, and travel gear.',
    extendedSummary: 'Merged fine 925 silver jewellery and direct-to-consumer e-commerce growth systems under one profitability stack. Built resilient Shopify CAPI tracking, unboxing Reels, and dynamic retargeting loops.',
    platforms: ['Meta ASC+ & DPA', 'Shopify Meta CAPI', 'Google Shopping & PMax', '9:16 Reels Lab'],
    metrics: [
      { label: 'Cutistic ROAS', value: '4.60x', hint: '₹7.45L attributed rev' },
      { label: 'HFS 925 Silver ROAS', value: '3.85x', hint: 'Up from 1.85x (386 orders)' },
      { label: '6-Mo Cohort Peak', value: '₹23.9L', hint: 'Month-6 dashboard revenue' },
    ],
    deliverables: [
      'Dual Meta Pixel + Server-Side CAPI webhook deduplication (8.7/10 Event Match Quality)',
      'Advantage+ Shopping & Dynamic Product Catalogue (DPA) browse/cart recovery',
      'Hallmark trust proof & custom engraving video Reels (38.2% hook rate on TravelKitSR)',
      'Performance Max brand exclusion guardrails and seasonal festive campaign sprints',
      'Order-level backend reconciliation to verify true MER beyond ad platform claims',
    ],
    clientExamples: ['HFS Mumineen (925 Silver)', 'Cutistic Gifts (D2C)', 'TravelKitSR (D2C Travel Accessories)'],
  },
  {
    id: 'apps-tech',
    category: 'apps-tech',
    categoryLabel: 'Apps, Travel-Tech & Food-Tech',
    title: 'Apps, Travel-Tech & Food-Tech Growth',
    subtitle: '2 High-Velocity Digital Platform & Delivery Apps',
    badge: 'CPI & CONVERSION',
    icon: '📱',
    description: 'City-tiered AI travel sign-up optimization and freshness-proof mobile app install acquisition across Meta Reels, Google UAC, and JioHotstar.',
    extendedSummary: 'Engineered acquisition funnels for Cura (AI travel-tech across India & US) and Koli Catch (Food-Tech: fresh seafood delivery app across Mumbai & Thane). Combined daily creative iteration with hard ad-set pruning.',
    platforms: ['Google App Campaigns (UAC)', 'Meta Reels & Web Sign-Ups', 'JioHotstar DSP', 'Firebase & GA4'],
    metrics: [
      { label: 'Cura CPR Drop', value: '₹278 → ₹149', hint: '-46% | +185% daily conv' },
      { label: 'Koli Catch CPI', value: '₹34 → ₹18', hint: '18,400+ app installs' },
      { label: 'First-Order Rate', value: '44%', hint: 'Up from 18% baseline' },
    ],
    deliverables: [
      'Google UAC optimization toward verified installs and first in-app purchases',
      'Daily creative iteration loops contrasting UGC Reels vs product walkthroughs',
      'Harbor-to-kitchen freshness proof videos & daily price rate cards for Food-Tech',
      'City-tier prospecting isolation (e.g. BLR–HYD at ₹133.92 CPR vs high-burn segments)',
      'JioHotstar connected video placements aligned with evening sports intent',
    ],
    clientExamples: ['Cura (Apps & Travel-Tech)', 'Koli Catch (Food-Tech: Fresh Seafood Delivery)'],
  },
  {
    id: 'b2b-industrial',
    category: 'b2b-industrial',
    categoryLabel: 'B2B, IT & Industrial',
    title: 'B2B Enterprise & Industrial Acquisition',
    subtitle: '2 Enterprise Software & Industrial Steel Clients',
    badge: 'B2B PIPELINE',
    icon: '⚙️',
    description: 'High-intent commercial search capture, LinkedIn decision-maker retargeting, and RFQ filtering for enterprise IT services and bulk industrial steel.',
    extendedSummary: 'Built distinct commercial pipelines for ITD Software (Enterprise Software & IT Services across Google Search + LinkedIn) and Jit Steels (Industrial & Manufacturing bulk steel supplies via exact-match Google Search).',
    platforms: ['Google Search Ads', 'LinkedIn Retargeting', 'GA4 Consultation Tracking', 'Call Extensions'],
    metrics: [
      { label: 'ITD Software CPL', value: '₹950', hint: 'Down from ₹1,650 (5.8% CVR)' },
      { label: 'Jit Steels Quote CPL', value: '₹550', hint: 'Down 50% (54 quotes/mo)' },
      { label: 'Qualified IT Leads', value: '85', hint: 'Out of 142 inquiries' },
    ],
    deliverables: [
      'Alloy-grade and enterprise software spec exact-match Search campaigns',
      'Aggressive negative keyword lists eliminating retail DIY, scrap, and student searches',
      'Account-based LinkedIn & Meta retargeting for software consultation decision makers',
      'Single-CTA enterprise RFQ and calendar booking landing page CRO',
      'Offline consultation & deal pipeline mapping in GA4/CRM',
    ],
    clientExamples: ['ITD Software (Professional Services & IT)', 'Jit Steels (Industrial & Manufacturing)'],
  },
  {
    id: 'local-services',
    category: 'local-services',
    categoryLabel: 'Local Services',
    title: 'Hyper-Local Beauty & Studio Growth',
    subtitle: 'Beauty & Local Services Footfall Engine',
    badge: '5 KM GEO-FENCED',
    icon: '✨',
    description: 'Strict 5 km radius Meta transformation reels and instant appointment booking forms designed to fill weekday salon & studio chairs.',
    extendedSummary: 'Replaced broad local awareness boosting with strict 5 km pin-drop Meta campaigns featuring before-and-after hair, skin, and bridal service reels paired with date/time slot lead forms.',
    platforms: ['Meta 5 km Geo-Fencing', 'Instagram Reels & Carousels', 'Meta Instant Lead Forms', 'WhatsApp Confirmations'],
    metrics: [
      { label: 'Booking CPL', value: '₹130', hint: 'Halved from ₹260' },
      { label: 'Booking Leads', value: '295', hint: '10.4% conversion rate' },
      { label: 'Targeting Radius', value: '5 km', hint: 'Local salon catchments' },
    ],
    deliverables: [
      'Pin-drop 5 km radius targeting to eliminate outside-catchment ad waste',
      'Before-and-after hair, keratin, and bridal transformation Reels & Carousels',
      'Meta Instant Forms collecting preferred appointment day and service package',
      'Weekday slot-filling promotional ad sets to stabilize off-peak utilization',
      'Direct WhatsApp reminder workflow for reception desk booking confirmation',
    ],
    clientExamples: ['Style & Shine Lounge (Beauty & Local Services)'],
  },
];

export default function IndustriesScaled() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModalItem, setActiveModalItem] = useState<IndustryItem | null>(null);

  const categories = [
    { id: 'all', label: 'All Verticals' },
    { id: 'logistics', label: 'Logistics & Freight' },
    { id: 'real-estate', label: 'Real Estate' },
    { id: 'd2c', label: 'D2C & Jewellery' },
    { id: 'apps-tech', label: 'Apps, Travel & Food' },
    { id: 'b2b-industrial', label: 'B2B, IT & Industrial' },
    { id: 'local-services', label: 'Local Services' },
  ];

  const filteredIndustries = industriesList.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesCategory;

    const matchesSearch =
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.platforms.some((p) => p.toLowerCase().includes(q)) ||
      item.deliverables.some((d) => d.toLowerCase().includes(q)) ||
      item.clientExamples.some((c) => c.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  return (
    <SlideScene id="industries-scaled" className="py-20 md:py-28 border-t border-[var(--border-subtle)] bg-[var(--bg-base)]">
      <div className="max-w-7xl mx-auto px-6 md:px-12">

        {/* SECTION HEADER — matching exact font size and boldness across the site */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-5 h-0.5 bg-[var(--accent-red)]" />
              <span className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">
                — INDUSTRIES WE&apos;VE SCALED
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15]">
              Proven frameworks across{' '}
              <span className="text-[var(--accent-red)]">high-growth verticals.</span>
            </h2>
          </div>

          <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-md">
            From cross-border freight logistics to luxury jewellery and direct-to-consumer scale, tailored performance playbooks engineered for measurable profitability.
          </p>
        </div>

        {/* FILTER BAR & SEARCH CONTROLS */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-10 pb-6 border-b border-[var(--border-subtle)]">
          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-[#191919] text-white dark:bg-[#F7F5F0] dark:text-[#191919] shadow-xs'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--text-secondary)]/30'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search platforms, metrics, brands..."
              className="w-full pl-9 pr-8 py-2 rounded-full text-xs bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-red)] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* INDUSTRY CARDS GRID */}
        {filteredIndustries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {filteredIndustries.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                onClick={() => setActiveModalItem(item)}
                className="group relative rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 flex flex-col justify-between hover:border-[var(--accent-red)]/50 hover:shadow-xl transition-all duration-300 cursor-pointer"
              >
                <div>
                  {/* Top Header Row */}
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl select-none" role="img" aria-label={item.categoryLabel}>
                        {item.icon}
                      </span>
                      <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-[var(--accent-red)]">
                        {item.categoryLabel}
                      </span>
                    </div>

                    <span className="px-2.5 py-1 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase bg-[var(--bg-card-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      {item.badge}
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] mb-1 group-hover:text-[var(--accent-red)] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--text-muted)] mb-4">
                    {item.subtitle}
                  </p>

                  {/* Description */}
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                    {item.description}
                  </p>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-[var(--bg-card-subtle)] border border-[var(--border-subtle)] mb-6">
                    {item.metrics.map((m, mIdx) => (
                      <div key={mIdx} className="text-center">
                        <div className="text-[9px] font-mono uppercase text-[var(--text-muted)] tracking-wider truncate">
                          {m.label}
                        </div>
                        <div className="text-base sm:text-lg font-black text-[var(--text-primary)] font-mono tracking-tight mt-0.5">
                          {m.value}
                        </div>
                        {m.hint && (
                          <div className="text-[8px] text-[var(--text-muted)] truncate mt-0.5">
                            {m.hint}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Channels & Platforms Tags */}
                  <div className="mb-6">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[var(--text-muted)] block mb-2 font-bold">
                      CORE CHANNELS &amp; TECH
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.platforms.map((plat) => (
                        <span
                          key={plat}
                          className="px-2.5 py-1 rounded-md text-[10px] font-mono font-medium bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                        >
                          {plat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Footer: Client Examples & Action */}
                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <div className="text-[11px] text-[var(--text-muted)] font-mono truncate max-w-[240px]">
                    Brands: <span className="text-[var(--text-primary)] font-semibold">{item.clientExamples.join(', ')}</span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-red)] group-hover:translate-x-1 transition-transform">
                    <span>View Playbook</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <Filter className="w-8 h-8 mx-auto text-[var(--text-muted)] mb-3" />
            <h4 className="text-base font-bold text-[var(--text-primary)] mb-1">
              No matching industry verticals found
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Try adjusting your search query or reset the vertical filter.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#191919] text-white dark:bg-white dark:text-[#191919] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* DETAILED PLAYBOOK MODAL */}
        <AnimatePresence>
          {activeModalItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ duration: 0.25 }}
                className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-2xl text-[var(--text-primary)]"
              >
                {/* Close Button */}
                <button
                  onClick={() => setActiveModalItem(null)}
                  className="absolute top-5 right-5 p-2 rounded-full bg-[var(--bg-card-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Close Playbook"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Modal Header */}
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{activeModalItem.icon}</span>
                  <span className="text-xs font-mono font-bold tracking-widest uppercase text-[var(--accent-red)]">
                    {activeModalItem.categoryLabel} · PLAYBOOK
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] mb-1">
                  {activeModalItem.title}
                </h3>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-6">
                  {activeModalItem.subtitle}
                </p>

                {/* Extended Strategy Summary */}
                <div className="p-4 rounded-xl bg-[var(--bg-card-subtle)] border border-[var(--border-subtle)] mb-6">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] block mb-1.5 font-bold">
                    STRATEGIC OVERVIEW &amp; POSITIONING
                  </span>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {activeModalItem.extendedSummary}
                  </p>
                </div>

                {/* Metrics Breakdown */}
                <div className="mb-6">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] block mb-2 font-bold">
                    VERIFIED PERFORMANCE BENCHMARKS
                  </span>
                  <div className="grid grid-cols-3 gap-3">
                    {activeModalItem.metrics.map((m, mIdx) => (
                      <div key={mIdx} className="p-3 rounded-xl bg-[var(--bg-base)] border border-[var(--border-subtle)] text-center">
                        <div className="text-[9px] font-mono uppercase text-[var(--text-muted)]">
                          {m.label}
                        </div>
                        <div className="text-xl font-black text-[var(--accent-red)] font-mono mt-0.5">
                          {m.value}
                        </div>
                        {m.hint && (
                          <div className="text-[9px] text-[var(--text-secondary)] mt-0.5">
                            {m.hint}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Execution Deliverables */}
                <div className="mb-6">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] block mb-2.5 font-bold">
                    CORE DELIVERABLES &amp; EXECUTION SCOPE
                  </span>
                  <div className="space-y-2">
                    {activeModalItem.deliverables.map((deliv, dIdx) => (
                      <div key={dIdx} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-red)] shrink-0 mt-0.5" />
                        <span>{deliv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Client Portfolio Examples */}
                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] block">
                      VERIFIED CLIENT EXAMPLES
                    </span>
                    <span className="font-bold text-[var(--text-primary)]">
                      {activeModalItem.clientExamples.join(' · ')}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setActiveModalItem(null);
                      const contact = document.getElementById('contact-section');
                      if (contact) contact.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[#191919] text-white dark:bg-[#F7F5F0] dark:text-[#191919] hover:bg-[var(--accent-red)] transition-colors cursor-pointer"
                  >
                    Scale Your Vertical
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </SlideScene>
  );
}

