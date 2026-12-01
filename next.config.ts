import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    allowedDevOrigins: ["127.0.0.1"],
    async rewrites() {
        const origin = process.env.FASTAPI_DEV_ORIGIN;
        if (!origin) return [];

        return [{
            source: "/api/py/:path*",
            destination: `${origin}/api/py/:path*`,
        }];
    },
};

export default nextConfig;
