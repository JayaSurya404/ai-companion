import type {
  NextConfig,
} from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/(.*)",

        headers: [
          {
            key: "Referrer-Policy",

            value:
              "strict-origin-when-cross-origin",
          },

          {
            key:
              "X-Content-Type-Options",

            value: "nosniff",
          },

          {
            key: "X-Frame-Options",

            value: "SAMEORIGIN",
          },

          {
            key:
              "Permissions-Policy",

            value:
              "camera=(self), microphone=(self), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;