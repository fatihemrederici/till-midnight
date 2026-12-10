import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Forward requests to these paths to the Java server, so the browser talks to one address.
    proxy: {
      "/stories": "http://localhost:8080",
      "/runs": "http://localhost:8080",
    },
  },
});
