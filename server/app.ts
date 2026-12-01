import express, { type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import multer from "multer";
import { handleApi, type ApiResponse } from "./api";
import { AUTH_COOKIE, cookieOptions } from "./lib/auth";

// Standalone Express server (local / Node hosts). It serves the same API as the
// Next.js route handler by adapting requests to the shared handler in ./api.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

function send(res: Response, result: ApiResponse) {
  if (result.setSession) res.cookie(AUTH_COOKIE, result.setSession, cookieOptions);
  if (result.clearSession) res.clearCookie(AUTH_COOKIE, { path: "/" });
  res.status(result.status).json(result.body);
}

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  // Reflect origin + allow cookies so a separately hosted frontend can call it.
  app.use(cors({ origin: true, credentials: true }));

  app.post("/api/admin/upload", upload.single("file"), async (req, res) => {
    const f = req.file;
    const result = await handleApi({
      method: "POST",
      path: ["admin", "upload"],
      query: new URLSearchParams(),
      body: {},
      token: req.cookies?.[AUTH_COOKIE],
      file: f ? { name: f.originalname, type: f.mimetype, data: f.buffer } : null,
    });
    send(res, result);
  });

  app.all("/api/*", async (req, res) => {
    const path = req.path
      .replace(/^\/api\/?/, "")
      .split("/")
      .filter(Boolean)
      .map(decodeURIComponent);
    const result = await handleApi({
      method: req.method,
      path,
      query: new URLSearchParams(req.query as Record<string, string>),
      body: req.body,
      token: req.cookies?.[AUTH_COOKIE],
    });
    send(res, result);
  });

  return app;
}
