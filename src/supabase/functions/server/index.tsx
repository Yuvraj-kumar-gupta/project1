import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { authRoutes } from "./auth-routes.tsx";
import { surveyRoutes } from "./survey-routes.tsx";
import { aiRoutes } from "./ai-routes.tsx";
import { publicRoutes } from "./public-routes.tsx";
import { analyticsRoutes } from "./analytics-routes.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Root endpoint
app.get("/", (c) => {
  return c.json({ 
    message: "Survey Builder API Server",
    version: "1.0.0",
    endpoints: [
      "/make-server-89508eda/health",
      "/make-server-89508eda/surveys",
      "/make-server-89508eda/ai",
      "/make-server-89508eda/public",
      "/make-server-89508eda/analytics"
    ]
  });
});

// Health check endpoint
app.get("/make-server-89508eda/health", (c) => {
  return c.json({ 
    status: "ok",
    timestamp: new Date().toISOString(),
    env: {
      hasSupabaseUrl: !!Deno.env.get("SUPABASE_URL"),
      hasServiceKey: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    }
  });
});

// Global error handler
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json(
    { error: 'Internal server error', message: err.message },
    500
  );
});

// Mount route modules
app.route("/make-server-89508eda/auth", authRoutes);
app.route("/make-server-89508eda/surveys", surveyRoutes);
app.route("/make-server-89508eda/ai", aiRoutes);
app.route("/make-server-89508eda/public", publicRoutes);
app.route("/make-server-89508eda", analyticsRoutes);

Deno.serve(app.fetch);