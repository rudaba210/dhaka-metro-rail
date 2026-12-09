import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://127.0.0.1:4181",
    ...(process.env.METRO_TEST_CHROME ? {
      launchOptions: { executablePath: process.env.METRO_TEST_CHROME },
    } : {}),
  },
  webServer: [
    { command: `"${process.env.METRO_TEST_PYTHON || "python"}" e2e/serve_backend.py`, url: "http://127.0.0.1:8181/" },
    {
      command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4181 --strictPort",
      url: "http://127.0.0.1:4181/",
      env: { VITE_API_ORIGIN: "http://127.0.0.1:8181" },
    },
  ],
});
