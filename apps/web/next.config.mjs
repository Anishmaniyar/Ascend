/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a self-contained server bundle for the Docker runtime stage.
  output: "standalone",
};

export default nextConfig;
