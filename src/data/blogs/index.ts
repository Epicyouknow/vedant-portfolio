import airFreightLeadGen from './air-freight-lead-generation.json';
import appUserAcquisition from './app-user-acquisition-cpi-optimization-jiohotstar.json';
import b2bLogistics from './b2b-logistics-cpl-reduction-search-intent.json';
import coldChainLogistics from './cold-chain-logistics-marketing.json';
import creativeTesting from './creative-testing-framework-20.json';
import curaScaling from './how-we-scaled-cura-meta-ads-cost-per-result.json';
import d2cShopify from './d2c-shopify-capi-meta-pixel-tracking.json';
import freightForwarderGoogleAds from './freight-forwarder-google-ads.json';
import ga4Tracking from './ga4-gtm-tracking-guide.json';
import giftingBrandAdStrategy from './gifting-brand-ad-strategy.json';
import googleVerification from './google-ads-account-suspension-advertiser-verification-guide.json';
import googlePmax from './google-ads-performance-max-guide.json';
import industrialGoogleAds from './industrial-google-ads-india.json';
import internationalCourierGoogleAds from './international-courier-google-ads.json';
import itServicesGoogleAds from './it-services-google-ads.json';
import jewelleryMetaAdsIndia from './jewellery-meta-ads-india.json';
import localBusinessFacebookAds from './local-business-facebook-ads.json';
import manageMultipleAdAccounts from './manage-multiple-ad-accounts.json';
import metaAdsVsGoogleAds from './meta-ads-vs-google-ads-d2c-india.json';
import metaAttribution from './meta-ads-attribution-2026.json';
import metaAdvantage from './meta-advantage-plus-explained.json';
import pmaxEcommerce from './performance-max-ecommerce-strategy.json';
import quickCommerceAdsIndia from './quick-commerce-ads-india.json';
import realEstateInstagramAds from './real-estate-instagram-ads.json';
import realEstateLeads from './real-estate-demand-gen-high-net-worth-buyer-leads.json';
import realEstateSiteVisitLeads from './real-estate-site-visit-leads.json';
import scaleLeadsFramework from './how-to-scale-leads-slash-cost-per-result-framework.json';
import seafoodDeliveryAppMarketing from './seafood-delivery-app-marketing.json';
import searchAds2026 from './search-ads-in-2026.json';
import seasonalCourier from './seasonal-festive-courier-ad-creative-matrix.json';
import travelAccessoriesInstagramAds from './travel-accessories-instagram-ads.json';
import travelTechMarketing from './travel-tech-performance-marketing-ai-itinerary-apps.json';
import advantagePlusLeads from './advantage-plus-leads-campaign-india.json';
import coachingLeadGenOffers from './coaching-lead-generation-offers.json';
import dpdpActLeadGen from './dpdp-act-lead-generation-india.json';
import googleAdsDietitians from './google-ads-for-dietitians.json';
import lookerStudioLeadReport from './looker-studio-lead-report.json';
import metaAdsCostIndia from './meta-ads-cost-in-india.json';
import metaAdsDoctorsClinics from './meta-ads-for-doctors-clinics.json';
import metaAdsGymCoachDietitian from './meta-ads-gym-coach-dietitian-leads.json';
import metaAndromedaCreative from './meta-andromeda-creative-strategy.json';
import metaLeadAdsFakeLeads from './meta-lead-ads-fake-leads-verification.json';
import metaOfflineConversions from './meta-offline-conversions-crm-capi.json';
import metaPartnershipAds from './meta-partnership-ads-india.json';
import q5MetaAdsIndia from './q5-meta-ads-india.json';
import whatsappLeadQualification from './whatsapp-lead-qualification.json';

export interface Author {
  name: string;
  role: string;
  avatar: string;
}

export interface SEOMeta {
  title: string;
  description: string;
  keywords: string[];
}

export interface BlogPost {
  title: string;
  slug: string;
  coverImage: string;
  seoMeta: SEOMeta;
  summary: string;
  content: string;
  tags: string[];
  category: string;
  author: Author;
  readingTime: string;
  publishDate: string;
  featured: boolean;
  views: number;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
}

const STATIC_BLOGS: BlogPost[] = [
  realEstateSiteVisitLeads as BlogPost,
  realEstateInstagramAds as BlogPost,
  internationalCourierGoogleAds as BlogPost,
  freightForwarderGoogleAds as BlogPost,
  coldChainLogistics as BlogPost,
  airFreightLeadGen as BlogPost,
  jewelleryMetaAdsIndia as BlogPost,
  giftingBrandAdStrategy as BlogPost,
  travelAccessoriesInstagramAds as BlogPost,
  seafoodDeliveryAppMarketing as BlogPost,
  quickCommerceAdsIndia as BlogPost,
  localBusinessFacebookAds as BlogPost,
  itServicesGoogleAds as BlogPost,
  industrialGoogleAds as BlogPost,
  manageMultipleAdAccounts as BlogPost,
  metaAdsVsGoogleAds as BlogPost,
  curaScaling as BlogPost,
  travelTechMarketing as BlogPost,
  scaleLeadsFramework as BlogPost,
  ga4Tracking as BlogPost,
  metaAttribution as BlogPost,
  pmaxEcommerce as BlogPost,
  googleVerification as BlogPost,
  b2bLogistics as BlogPost,
  d2cShopify as BlogPost,
  realEstateLeads as BlogPost,
  appUserAcquisition as BlogPost,
  seasonalCourier as BlogPost,
  googlePmax as BlogPost,
  searchAds2026 as BlogPost,
  metaAdvantage as BlogPost,
  creativeTesting as BlogPost,
  advantagePlusLeads as BlogPost,
  coachingLeadGenOffers as BlogPost,
  dpdpActLeadGen as BlogPost,
  googleAdsDietitians as BlogPost,
  lookerStudioLeadReport as BlogPost,
  metaAdsCostIndia as BlogPost,
  metaAdsDoctorsClinics as BlogPost,
  metaAdsGymCoachDietitian as BlogPost,
  metaAndromedaCreative as BlogPost,
  metaLeadAdsFakeLeads as BlogPost,
  metaOfflineConversions as BlogPost,
  metaPartnershipAds as BlogPost,
  q5MetaAdsIndia as BlogPost,
  whatsappLeadQualification as BlogPost,
];

export { STATIC_BLOGS };

/**
 * Returns static blogs with appropriate cover images. Safe for both client and server components.
 */
export function getAllBlogs(): BlogPost[] {
  return STATIC_BLOGS.map((blog) => ({
    ...blog,
    coverImage: blog.coverImage || `/covers/${blog.slug}.svg`,
  })).sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
}

export function getBlogBySlug(slug: string): BlogPost | null {
  const all = getAllBlogs();
  const blog = all.find((b) => b.slug === slug);
  if (!blog) return null;
  return {
    ...blog,
    coverImage: blog.coverImage || `/covers/${blog.slug}.svg`,
  };
}

export function getFeaturedBlog(): BlogPost | null {
  const all = getAllBlogs();
  const featured = all.find((blog) => blog.featured) || all[0] || null;
  if (!featured) return null;
  return {
    ...featured,
    coverImage: featured.coverImage || `/covers/${featured.slug}.svg`,
  };
}

