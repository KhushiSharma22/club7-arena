import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return process.env.CLUB7_PREVIEW_MODE === "1"
      ? [{source:"/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow"}]}]
      : [];
  },
  images: {
    qualities: [75, 90],
  },
};

export default nextConfig;
