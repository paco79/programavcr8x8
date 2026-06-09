const express = require("express");
const https = require("https");
const http = require("http");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const dotenv = require("dotenv");

const authRoutes = require("./routes/auth");
const vehicleRoutes = require("./routes/vehicles");
const logRoutes = require("./routes/logs");
const { requireAuth } = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/error");

dotenv.config();

const app = express();

const maintenanceMode = String(process.env.MAINTENANCE_MODE || "false").toLowerCase() === "true";
const allowLocalhost = String(process.env.ALLOW_LOCALHOST || "true").toLowerCase() === "true";
const vpnCidr = process.env.VPN_CIDR || "";
const logPath = process.env.LOG_PATH || "C:\\Logs\\programavcr8x8\\access.log";

const corsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

const ensureLogPath = () => {
  try {
    const dir = path.dirname(logPath);
    fs.mkdirSync(dir, { recursive: true });
  } catch (err) {
    console.error("Failed to create log directory:", err.message);
  }
};

const writeAccessLog = (req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    try {
      const duration = Date.now() - start;
      const line = [
        new Date().toISOString(),
        req.ip,
        req.method,
        req.originalUrl,
        res.statusCode,
        `${duration}ms`
      ].join(" ");
      fs.appendFile(logPath, `${line}\r\n`, () => {});
    } catch (err) {
      // ignore logging errors
    }
  });
  next();
};

const parseIpv4 = (ip) => {
  if (!ip) return null;
  if (ip.startsWith("::ffff:")) return ip.slice(7);
  if (ip === "::1") return "127.0.0.1";
  return ip;
};

const ipToInt = (ip) => {
  const parts = ip.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) return null;
  return (
    (parts[0] << 24) +
    (parts[1] << 16) +
    (parts[2] << 8) +
    parts[3]
  ) >>> 0;
};

const isIpInCidr = (ip, cidr) => {
  if (!cidr) return true;
  const [range, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  const ipInt = ipToInt(ip);
  const rangeInt = ipToInt(range);
  if (ipInt === null || rangeInt === null || Number.isNaN(bits)) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
};

const vpnWhitelist = (req, res, next) => {
  const rawIp = parseIpv4(req.ip);
  if (allowLocalhost && (rawIp === "127.0.0.1" || rawIp === "localhost")) {
    return next();
  }
  if (!vpnCidr) return next();
  if (rawIp && isIpInCidr(rawIp, vpnCidr)) return next();
  return res.status(403).json({ message: "Access denied" });
};

ensureLogPath();
app.use(helmet());
app.use(writeAccessLog);
app.use(vpnWhitelist);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (corsOrigins.length === 0 || corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    }
  })
);
app.use(express.json({ limit: process.env.JSON_LIMIT || "1mb" }));
app.use(mongoSanitize());

if (maintenanceMode) {
  app.get("/health", (req, res) => {
    res.json({ status: "maintenance" });
  });

  app.use((req, res) => {
    res.status(503).send(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>En mantenimiento</title>
    <style>
      body{font-family: Arial, sans-serif;background:#0f172a;color:#e2e8f0;margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center}
      .card{max-width:560px;padding:32px 36px;border-radius:16px;background:#111827;box-shadow:0 10px 30px rgba(0,0,0,.4)}
      h1{margin:0 0 12px 0;font-size:24px}
      p{margin:0 0 8px 0;line-height:1.5}
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Estamos en mantenimiento</h1>
      <p>Estamos aplicando mejoras y volveremos a estar disponibles en breve.</p>
      <p>Gracias por tu paciencia.</p>
    </div>
  </body>
</html>`);
  });
}

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/logs", logRoutes);

const uploadsDir = path.join(__dirname, "..", "uploads");

const serveUpload = (req, res) => {
  const fileName = path.basename(req.params.filename || "");
  const filePath = path.join(uploadsDir, fileName);
  fs.access(filePath, fs.constants.R_OK, (err) => {
    if (err) {
      return res.status(404).json({ message: "File not found" });
    }
    return res.sendFile(filePath);
  });
};

app.get("/api/files/:filename", requireAuth, serveUpload);
app.get("/uploads/:filename", requireAuth, serveUpload);

const frontendDist = path.join(__dirname, "..", "..", "frontend", "dist");
const frontendIndex = path.join(frontendDist, "index.html");

app.use(express.static(frontendDist));
app.use((req, res, next) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
    return next();
  }
  fs.access(frontendIndex, fs.constants.R_OK, (err) => {
    if (err) {
      return next();
    }
    return res.sendFile(frontendIndex);
  });
});
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3001;
const mongoUri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;
const sslKeyPath = process.env.SSL_KEY_PATH || "";
const sslCertPath = process.env.SSL_CERT_PATH || "";
const sslPfxPath = process.env.SSL_PFX_PATH || "";
const sslPfxPassphrase = process.env.SSL_PFX_PASSPHRASE || "";

if (!mongoUri) {
  console.error("Missing MONGODB_URI");
  process.exit(1);
}

if (!jwtSecret) {
  console.error("Missing JWT_SECRET");
  process.exit(1);
}

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log("MongoDB connected");
    let server;
    if (sslPfxPath || (sslKeyPath && sslCertPath)) {
      try {
        let options = {};
        if (sslPfxPath) {
          options.pfx = fs.readFileSync(sslPfxPath);
          if (sslPfxPassphrase) {
            options.passphrase = sslPfxPassphrase;
          }
        } else {
          options.key = fs.readFileSync(sslKeyPath);
          options.cert = fs.readFileSync(sslCertPath);
        }
        server = https.createServer(options, app);
        server.listen(port, () => {
          console.log(`HTTPS API running on port ${port}`);
        });
      } catch (err) {
        console.error("HTTPS config error:", err.message);
        server = http.createServer(app);
        server.listen(port, () => {
          console.log(`HTTP API running on port ${port}`);
        });
      }
    } else {
      server = http.createServer(app);
      server.listen(port, () => {
        console.log(`HTTP API running on port ${port}`);
      });
    }
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

