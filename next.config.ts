import type { NextConfig } from 'next';
import { env } from './src/lib/env';

// Validate configuration before starting development or creating a build.
void env;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
