import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['pdf-lib', 'bcryptjs'],
};

export default nextConfig;
