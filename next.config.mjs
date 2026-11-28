/** @type {import('next').NextConfig} */

// Cabeceras de seguridad para todo el sitio.
//  - frame-ancestors / X-Frame-Options: ningún otro sitio puede incrustar estas páginas (evita el "clickjacking").
//  - nosniff, Referrer-Policy y Permissions-Policy: endurecimiento básico del navegador.
// No se define una CSP completa porque el sitio carga Google Analytics, Clarity, Turnstile y LinkedIn;
// si se agrega, probarla antes en modo "Content-Security-Policy-Report-Only".
const cabeceras = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: cabeceras }];
  },
};

export default nextConfig;
