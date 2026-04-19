/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disabled to avoid double-init issues with Blockly's DOM injection
  transpilePackages: ['blockly'],
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    return config;
  },
};

module.exports = nextConfig;
