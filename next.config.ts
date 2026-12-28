import type { NextConfig } from "next";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self'",
  "font-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://api.nihiloba.com/api/restaurants/photos/ https://api.nihiloba.com/api/apartments/photos/ https://api.nihiloba.com/api/public/shida/businesses/",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "upgrade-insecure-requests",
].join("; ");

const permissionsPolicy = "accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(self), publickey-credentials-create=(self), usb=(), browsing-topics=()";

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: permissionsPolicy,
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-XSS-Protection", value: "0" },
];

const privatePageHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Pragma", value: "no-cache" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  trailingSlash: true,
  experimental: {
    // Bound per-image native work and avoid retaining decoded operation caches.
    // This does not limit the number of simultaneous image requests.
    imgOptConcurrency: 1,
    imgOptOperationCache: false,
  },
  async redirects() {
    return ["services", "wenze"].flatMap(market => [
      {source: `/fr/${market}/`, destination: `/fr/shida/${market}/`, permanent: true},
      {source: `/shida/fr/${market}/`, destination: `/fr/shida/${market}/`, permanent: true},
    ]);
  },
  async headers() {
    return [
      { source: "/shida/space/:path*", headers: privatePageHeaders },
      { source: "/shida/deletion/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/deletion/:path*", headers: privatePageHeaders },
      { source: "/shida/appartements/publier/:path*", headers: privatePageHeaders },
      { source: "/shida/appartements/mes-logements/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/appartements/mes-logements/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/appartements/publier/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/space/:path*", headers: privatePageHeaders },
      { source: "/shida/my-applications/:path*", headers: privatePageHeaders },
      { source: "/shida/seller/:path*", headers: privatePageHeaders },
      { source: "/shida/school-receipts/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/school-receipts/:path*", headers: privatePageHeaders },
      { source: "/:lang(en|fr|ln|sw)/shida/seller/:path*", headers: privatePageHeaders },
      { source: "/en/shida/my-applications/:path*", headers: privatePageHeaders },
      { source: "/fr/shida/mes-candidatures/:path*", headers: privatePageHeaders },
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/((?!_next/static/).*)",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
      // Next owns hashed /_next/static assets. Only these mutable public files
      // may override the private default. Never allowlist by extension.
      ...[
        "/shida-logo\\.png",
        "/NIHILOBA_logo\\.png",
        "/about/about-baobab\\.png",
        "/about/about-hero-kinshasa\\.png",
        "/about/about-opportunity-city\\.png",
        "/about/about-river-sunset\\.png",
        "/candidate-print/DejaVuSans-Bold\\.ttf",
        "/candidate-print/NotoSans-Regular\\.ttf",
      ].map(source => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }],
      })),
      { source: "/shida/advice/:path*", headers: [...privatePageHeaders, { key: "Referrer-Policy", value: "no-referrer" }] },
      ...["/shida/organisations/preview", "/:lang(en|fr|ln|sw)/shida/organisations/preview"].map(source => ({
        source,
        headers: [...privatePageHeaders,
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy.replace("frame-ancestors 'none'", "frame-ancestors https://business.nihiloba.com") },
        ],
      })),
      ...["/shida/emplois/preview", "/:lang(en|fr|ln|sw)/shida/emplois/preview"].map(source => ({
        source,
        headers: [...privatePageHeaders,
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy
            .replace("frame-ancestors 'none'", "frame-ancestors https://business.nihiloba.com")
            .replace("form-action 'self'", "form-action 'none'")
            .replace("connect-src 'self'", "connect-src 'none'") },
        ],
      })),
      ...["/shida/wenze/transaction", "/:lang(en|fr|ln|sw)/shida/wenze/transaction"].map(source => ({
        source,
        headers: [...privatePageHeaders, {key: "Referrer-Policy", value: "no-referrer"}],
      })),
      ...["/shida/wenze/transaction/scan", "/:lang(en|fr|ln|sw)/shida/wenze/transaction/scan"].map(source => ({
        source,
        headers: [...privatePageHeaders, {key: "Referrer-Policy", value: "no-referrer"},
          {key: "Permissions-Policy", value: permissionsPolicy.replace("camera=()", "camera=(self)")}],
      })),
      ...["/shida/:path*", "/:lang(en|fr|ln|sw)/shida/:path*", "/api/shida/:path*"].map(source => ({
        source,
        has: [{ type: "cookie" as const, key: "nihiloba_test_marketplace_session" }],
        headers: [...privatePageHeaders, {key:"Vary",value:"Cookie"}, {key:"Referrer-Policy",value:"no-referrer"}],
      })),
      ...["/shida/business-login/:path*", "/:lang(en|fr|ln|sw)/shida/business-login/:path*"].map(source=>({source,headers:[...privatePageHeaders,{key:"Referrer-Policy",value:"strict-origin"},{key:"Content-Security-Policy",value:contentSecurityPolicy.replace("form-action 'self'","form-action 'self' https://business.nihiloba.com")}]})),
      { source: "/shida/register/:path*", headers: [...privatePageHeaders, { key: "Referrer-Policy", value: "strict-origin" }, { key: "Content-Security-Policy", value: contentSecurityPolicy.replace("form-action 'self'", "form-action 'self' https://business.nihiloba.com") }] },
      { source: "/:lang(en|fr|ln|sw)/shida/register/:path*", headers: [...privatePageHeaders, { key: "Referrer-Policy", value: "strict-origin" }, { key: "Content-Security-Policy", value: contentSecurityPolicy.replace("form-action 'self'", "form-action 'self' https://business.nihiloba.com") }] },
    ];
  },
  images: {
    qualities: [60, 75],
    // Keep revocable account and marketplace photos out of Next's persistent optimizer cache.
    localPatterns: [
      {pathname: "/images/**"}, {pathname: "/shida/**"}, {pathname: "/product/**"},
      {pathname: "/home/**"}, {pathname: "/about/**"},
      {pathname: "/NIHILOBA_logo.png"}, {pathname: "/shida-logo.png"},
      {pathname: "/founder-francis-mabala.jpeg"},
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/dbrxpvmzp/image/upload/**",
      },
    ],
  },
};

export default nextConfig;
