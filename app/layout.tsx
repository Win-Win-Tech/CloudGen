import type { Metadata } from "next";
import { Raleway, Source_Sans_3 } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { ClickToChat } from "@/components/ClickToChat";
import { WhatsAppChat } from "@/components/WhatsAppChat";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { TawkTo } from "@/components/TawkTo";
import { GA_ID } from "@/lib/analytics";
import { homeFaqJsonLd, homeServiceListJsonLd } from "@/lib/homeSeo";
import { absoluteUrl } from "@/lib/seo";
import { PRIMARY_META_KEYWORDS } from "@/lib/seoKeywords";
import { site } from "@/lib/site";
import { socialProfileUrls } from "@/lib/social";
import { SOLUTION_PACKAGES } from "@/lib/solutions";
import { TESTIMONIALS } from "@/lib/testimonials";
import "./globals.css";

const display = Raleway({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700", "800"],
});

const body = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `Guard Tour & Attendance Software India | ${site.product} by ${site.company}`,
    template: `%s | ${site.company}`,
  },
  description: site.description,
  applicationName: site.product,
  keywords: PRIMARY_META_KEYWORDS,
  authors: [{ name: site.company, url: site.companyUrl }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    alternateLocale: [
      "en_US",
      "en_GB",
      "en_MY",
      "en_SG",
      "en_AE",
      "en_AU",
      "en_NZ",
      "en_PH",
      "en_ID",
      "en_HK",
      "en_ZA",
      "en_CA",
      "en_IE",
      "en_NL",
      "en_DE",
    ],
    siteName: site.company,
    title: `Guard Tour System & Face Attendance Software | ${site.product}`,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `Guard Tour System & Face Attendance Software | ${site.product}`,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  category: "technology",
  icons: {
    icon: [{ url: site.logo, type: "image/jpeg" }],
    apple: [{ url: "/apple-touch-icon.png" }],
    shortcut: [site.logo],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const reviewCount = TESTIMONIALS.length;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: site.company,
        url: site.url,
        email: site.email,
        telephone: site.phone,
        logo: absoluteUrl(site.logo),
        image: absoluteUrl(site.logo),
        sameAs: [
          site.playStoreUrl,
          site.companyUrl,
          `https://wa.me/${site.phone.replace(/\D/g, "")}`,
          ...socialProfileUrls(),
        ],
        address: {
          "@type": "PostalAddress",
          streetAddress: "No. 3/634, Kalvi Nagar North, Alampatti, Nagamalai Pudukottai",
          addressLocality: "Madurai",
          addressRegion: "Tamil Nadu",
          postalCode: "625019",
          addressCountry: "IN",
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: site.phone,
            contactType: "sales",
            areaServed: ["IN", "MY", "Worldwide"],
            availableLanguage: ["English", "Tamil"],
          },
        ],
      },
      {
        "@type": "LocalBusiness",
        "@id": `${absoluteUrl("/")}#localbusiness`,
        name: site.company,
        image: absoluteUrl(site.logo),
        url: site.url,
        telephone: site.phone,
        email: site.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: "No. 3/634, Kalvi Nagar North, Alampatti, Nagamalai Pudukottai",
          addressLocality: "Madurai",
          addressRegion: "Tamil Nadu",
          addressCountry: "IN",
        },
        areaServed: [
          { "@type": "Country", name: "India" },
          { "@type": "Country", name: "Malaysia" },
        ],
        priceRange: "$$",
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${absoluteUrl("/")}#software`,
        name: site.product,
        alternateName: [site.appName, "Smart Patrol", "Guards app"],
        applicationCategory: "BusinessApplication",
        operatingSystem: "Android, Web",
        description: site.description,
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: String(SOLUTION_PACKAGES[0].inrMonthly ?? 2500),
          availability: "https://schema.org/InStock",
          url: absoluteUrl("/pricing"),
          description:
            "From ₹2,500 / month for Smart Patrol Attendance (Ticket Complaints Tracking included)",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          reviewCount: String(reviewCount),
          bestRating: "5",
          worstRating: "1",
        },
        publisher: {
          "@type": "Organization",
          name: site.company,
          url: site.url,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        name: site.company,
        url: site.url,
        inLanguage: ["en-IN", "en"],
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${absoluteUrl("/blog")}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      homeFaqJsonLd(),
      homeServiceListJsonLd(),
      ...TESTIMONIALS.slice(0, 5).map((t) => ({
        "@type": "Review",
        author: {
          "@type": "Person",
          name: t.personName,
        },
        reviewBody: t.quote,
        itemReviewed: {
          "@type": "SoftwareApplication",
          name: site.product,
        },
        publisher: {
          "@type": "Organization",
          name: t.company,
        },
      })),
    ],
  };

  return (
    <html lang="en-IN">
      <head>
        {/* Raw Google tag — must NOT use next/script (that wraps in self.__next_s and GA cannot detect it) */}
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />
        <script
          id="google-tag-gtag"
          dangerouslySetInnerHTML={{
            __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${GA_ID}');
`,
          }}
        />
        {/* Official Tawk embed in <head> so worldwide visitors register ASAP.
            Country Restriction must stay OFF (see /api/cron/tawk-global). */}
        <script
          id="tawk-embed-bootstrap"
          dangerouslySetInnerHTML={{
            __html: `
var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
Tawk_API.onLoad=function(){ if(Tawk_API.hideWidget) Tawk_API.hideWidget(); };
Tawk_API.onChatMinimized=function(){ if(Tawk_API.hideWidget) Tawk_API.hideWidget(); };
Tawk_API.onChatHidden=function(){ if(Tawk_API.hideWidget) Tawk_API.hideWidget(); };
(function(){
  if(!${JSON.stringify(Boolean(site.tawkPropertyId && site.tawkWidgetId))}) return;
  var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
  s1.async=true;
  s1.src=${JSON.stringify(`https://embed.tawk.to/${site.tawkPropertyId}/${site.tawkWidgetId}`)};
  s1.charset="UTF-8";
  s1.setAttribute("crossorigin","*");
  s1.setAttribute("data-tawk-embed","true");
  s0.parentNode.insertBefore(s1,s0);
})();
`,
          }}
        />
      </head>
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Header />
        <main>{children}</main>
        <Footer />
        <ClickToChat />
        <WhatsAppChat />
        <TawkTo />
        <Analytics />
      </body>
    </html>
  );
}
