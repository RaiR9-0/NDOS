/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  webpack: (config, { isServer }) => {
    // CesiumJS necesita estos plugins de webpack para funcionar correctamente
    config.module.rules.push({
      test: /\.js$/,
      include: /node_modules\/cesium/,
      use: { loader: "babel-loader" },
    });
    return config;
  },

  // Headers de seguridad
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",          value: "DENY" },
          { key: "X-Content-Type-Options",    value: "nosniff" },
          { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
