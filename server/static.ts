import express, { type Express } from "express";
import fs from "fs";
import path from "path";

// In production (CJS bundle), import.meta.url is undefined
// The dist folder structure is: dist/public/ (client) and dist/index.cjs (server)
// Since the server bundle is at dist/index.cjs, we need to resolve dist/public relative to that
export function serveStatic(app: Express) {
  // In production, the bundled server is at dist/index.cjs
  // So dist/public is at process.cwd()/dist/public
  const distPath = path.resolve(process.cwd(), "dist", "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
