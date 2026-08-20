import type { NextConfig } from "next";

import { readHttpOrigin } from "./src/shared/runtime-configuration";

readHttpOrigin(process.env, "APP_BASE_URL");

const nextConfig: NextConfig = {};

export default nextConfig;
