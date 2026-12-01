import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
