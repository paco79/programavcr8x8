const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const XLSX = require("xlsx");
const Vehicle = require("../models/Vehicle");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const buildCodes = () => {
  const codes = [];
  for (let i = 1; i <= 50; i += 1) {
    const suffix = String(i).padStart(2, "0");
    codes.push(`VCI${suffix}`);
  }
  for (let i = 1; i <= 50; i += 1) {
    const suffix = String(i).padStart(2, "0");
    codes.push(`VCZ${suffix}`);
  }
  return codes;
};

const isVcz = (model) => String(model || "").toUpperCase().startsWith("VCZ");

const buildSwEquipment = (code) => {
  if (isVcz(code)) {
    return {
      mcu: "1.15.4",
      panels: "1.00",
      pcu: "1.15.4",
      wcu: "1.17",
      bmPcu: "1.00",
      eos: "1.17",
      soMcu: "1.00"
    };
  }
  return {
    mcu: "1.15.4",
    soMcu: "1.00",
    pdu: "1.15.4",
    pcu: "1.15.4",
    wcu: "1.17",
    ccp: "1.00",
    gcp: "1.00",
    msu: "1.00",
    sps: "1.00",
    sgs: "1.00",
    bmPcu: "1.00",
    bmSgs: "1.00",
    bmSps: "1.00"
  };
};

const buildTowerFromModel = (model) => {
  if (!model) return "";
  const match = String(model).match(/(\d+)/);
  if (!match) return "";
  const number = match[1].padStart(2, "0");
  const prefix = String(model).startsWith("VCZ") ? "W12" : "W30";
  return `${prefix}-${number}`;
};

const buildSeedData = (code, ownerId) => ({
  owner: ownerId,
  model: code,
  tower: buildTowerFromModel(code),
  location: "Sevilla",
  status: "Semi-Operacional",
  swInstalled: "0.17.4",
  incidentsRemaining: 4,
  carWeek: "CW48",
  updatedBy: "F. Sanchez",
  swEquipment: buildSwEquipment(code),
  tasks: [
    {
      title: "ATP",
      status: "Cerrada",
      dueDate: new Date("2025-11-19"),
      notes: "Pruebas completas"
    },
    {
      title: "Pruebas de lluvia",
      status: "Cerrada",
      dueDate: new Date("2025-11-19"),
      notes: "Sin incidencias"
    },
    {
      title: "Pruebas de aceptacion",
      status: "Bloqueada",
      dueDate: new Date("2025-11-20"),
      notes: "Pendiente de incidencia"
    }
  ],
  incidents: [
    {
      code: "P01742",
      title: "Entra agua por escotilla",
      status: "Cerrada",
      dueDate: new Date("2025-11-19")
    },
    {
      code: "P01651",
      title: "Cambio SP5",
      status: "Bloqueada",
      dueDate: new Date("2025-11-19")
    }
  ],
  materials: [
    {
      week: "CW47",
      partNumber: "P01651",
      material: "SP5",
      quantity: 1,
      requestDate: new Date("2025-11-15"),
      receiptDate: new Date("2025-11-20"),
      status: "Pedido",
      description: "Peticion SP5"
    },
    {
      week: "CW47",
      partNumber: "003",
      material: "SPS",
      quantity: 1,
      requestDate: new Date("2025-11-16"),
      receiptDate: new Date("2025-11-19"),
      status: "Recibido",
      description: "Cambio SPS"
    }
  ],
  actionPlan: [
    {
      title: "Prueba lluvia",
      status: "Abierta",
      date: new Date("2025-11-19")
    },
    {
      title: "Cambio SP5",
      status: "Bloqueada",
      date: new Date("2025-11-20")
    },
    {
      title: "Actualizar SW",
      status: "Abierta",
      date: new Date("2025-11-21")
    }
  ],
  cannibalizations: [
    {
      code: "100",
      title: "Solenoide VCI005",
      status: "Cerrado",
      etaDate: new Date("2025-11-20"),
      fromSerial: "W30-A-XXX",
      toSerial: "W30-A-YYY"
    }
  ]
});

const ITEM_FIELDS = {
  task: "tasks",
  incident: "incidents",
  material: "materials",
  actionPlan: "actionPlan",
  cannibalization: "cannibalizations"
};

const resolveUpdatedBy = (user) => user?.name || user?.email || "Usuario";

const normalizeHeader = (value) =>
  (value || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");

const isEmptyValue = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value === "number") return Number.isNaN(value);
  return String(value).trim() === "";
};

const toText = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "number") return String(value);
  return String(value).trim();
};

const extractModel = (value) => {
  const text = toText(value).toUpperCase();
  const match = text.match(/VC[IZ]\s*\d+/);
  if (!match) return "";
  return match[0].replace(/\s+/g, "");
};

const mapRowToUpdates = (row, headerMap) => {
  const get = (key) => row[headerMap[key]] ?? "";
  const updates = {};
  const setIf = (path, value) => {
    if (isEmptyValue(value)) return;
    updates[path] = toText(value);
  };

  setIf("location", get("location"));
  setIf("status", get("status"));
  setIf("swInstalled", get("swinstalled"));
  setIf("carWeek", get("carweek"));

  setIf("serials.ws", get("snws"));
  setIf("serials.mcu", get("snmcu"));
  setIf("serials.pcu", get("snpcu"));
  setIf("serials.eos", get("sneos"));

  setIf("swEquipment.mcu", get("swmcu"));
  setIf("swEquipment.soMcu", get("somcu"));
  setIf("swEquipment.pdu", get("swpdu"));
  setIf("swEquipment.pcu", get("swpcu"));
  setIf("swEquipment.wcu", get("swwcu"));
  setIf("swEquipment.ccp", get("swccp"));
  setIf("swEquipment.gcp", get("swgcp"));
  if (!updates["swEquipment.ccp"]) {
    setIf("swEquipment.ccp", get("swpanels"));
  }
  setIf("swEquipment.msu", get("swmsu"));
  setIf("swEquipment.sps", get("swsps"));
  setIf("swEquipment.sgs", get("swsgs"));
  setIf("swEquipment.bmPcu", get("bmpcu"));
  setIf("swEquipment.bmSgs", get("bmsgs"));
  setIf("swEquipment.bmSps", get("bmsps"));
  setIf("swEquipment.eos", get("sweos"));

  return updates;
};

const buildHeaderMap = (headers) => {
  const map = {};
  headers.forEach((header, idx) => {
    const key = normalizeHeader(header);
    if (!key) return;
    map[key] = idx;
  });

  const resolve = (target, options) => {
    const found = options.find((option) => map[option] !== undefined);
    if (found) map[target] = map[found];
  };

  resolve("model", ["novehicleorboard", "novehicle", "vehiculo", "vehicle", "board", "nosistema"]);
  resolve("location", ["location", "ubicacion", "localizacion"]);
  resolve("status", ["currentstatus", "estado", "status"]);
  resolve("swinstalled", ["swactual", "swinstalled", "softwareactual", "currentsoftware"]);
  resolve("carweek", ["car", "carweek", "fechaprevistacar"]);

  resolve("snws", ["snrws", "snws", "ws"]);
  resolve("snmcu", ["snmcu"]);
  resolve("snpcu", ["snpcu"]);
  resolve("sneos", ["sneos"]);

  resolve("swmcu", ["swmcu", "mcusw", "versionmcu"]);
  resolve("swpdu", ["swpdu", "pdusw", "versionpdu"]);
  resolve("swpcu", ["swpcu", "pcusw", "versionpcu"]);
  resolve("swwcu", ["swwcu", "wcusw", "versionwcu"]);
  resolve("swpanels", ["swpaneles", "swpanels", "paneles", "panelesw"]);
  resolve("swmsu", ["swmsu", "msusw", "versionmsu"]);
  resolve("swsps", ["swsps", "spssw", "versionsps"]);
  resolve("swsgs", ["swsgs", "sgssw", "versionsgs"]);
  resolve("bmpcu", ["bmpcu"]);
  resolve("bmsgs", ["bmsgs"]);
  resolve("bmsps", ["bmsps"]);
  resolve("sweos", ["sweos", "eossw", "versioneos"]);

  return map;
};

const isLikelyHeaderRow = (row) => {
  const joined = row.map((cell) => normalizeHeader(cell)).join(" ");
  const hints = ["novehicle", "vehiculo", "vehicle", "location", "ubicacion", "status", "estado", "sw"];
  return hints.some((hint) => joined.includes(hint));
};

const findHeaderRowIndex = (rows) => {
  const limit = Math.min(rows.length, 5);
  for (let i = 0; i < limit; i += 1) {
    if (isLikelyHeaderRow(rows[i] || [])) return i;
  }
  return 0;
};

const extractModelFromRow = (row, headerMap) => {
  const modelValue =
    row[headerMap.model] ||
    row[headerMap.novehicle] ||
    row[headerMap.vehiculo] ||
    row[headerMap.vehicle];
  let model = extractModel(modelValue);
  if (model) return model;
  for (const cell of row) {
    model = extractModel(cell);
    if (model) return model;
  }
  return "";
};

const uploadsDir = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^\w.-]+/g, "_");
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}-${safeName}`);
  }
});

const allowedMimes = (process.env.UPLOAD_MIMES || "")
  .split(",")
  .map((mime) => mime.trim())
  .filter(Boolean);

const upload = multer({
  storage,
  limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 50) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMimes.length === 0) {
      return cb(null, true);
    }
    if (allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error("Invalid file type"));
  }
});

const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 50) * 1024 * 1024 }
});

router.use(requireAuth);

router.post("/bootstrap", async (req, res, next) => {
  try {
    const existingVehicles = await Vehicle.find({ owner: req.user._id });
    const existingSet = new Set(existingVehicles.map((vehicle) => vehicle.model));
    const missingCodes = buildCodes().filter((code) => !existingSet.has(code));
    let createdCount = 0;
    if (missingCodes.length > 0) {
      const vehicles = missingCodes.map((code) => buildSeedData(code, req.user._id));
      const created = await Vehicle.insertMany(vehicles);
      createdCount = created.length;
    }

    const updates = existingVehicles.map(async (vehicle) => {
      if (!vehicle.model) {
        await Vehicle.deleteOne({ _id: vehicle._id, owner: req.user._id });
        return;
      }
      const defaults = buildSeedData(vehicle.model, req.user._id);
      let changed = false;
      if (!vehicle.location) {
        vehicle.location = defaults.location;
        changed = true;
      }
      if (!vehicle.status) {
        vehicle.status = defaults.status;
        changed = true;
      }
      if (!vehicle.swInstalled) {
        vehicle.swInstalled = defaults.swInstalled;
        changed = true;
      }
      if (vehicle.incidentsRemaining === undefined || vehicle.incidentsRemaining === null) {
        vehicle.incidentsRemaining = defaults.incidentsRemaining;
        changed = true;
      }
      if (!vehicle.carWeek) {
        vehicle.carWeek = defaults.carWeek;
        changed = true;
      }
      if (!vehicle.updatedBy) {
        vehicle.updatedBy = defaults.updatedBy;
        changed = true;
      }
      const hasValue = (value) =>
        value !== undefined && value !== null && String(value).trim() !== "";
      const requiredSwKeys = isVcz(vehicle.model)
        ? ["mcu", "soMcu", "panels", "pcu", "wcu", "bmPcu", "eos"]
        : ["mcu", "soMcu", "pdu", "pcu", "wcu", "ccp", "gcp", "msu", "sps", "sgs", "bmPcu", "bmSgs", "bmSps"];
      const hasAllSw = requiredSwKeys.every((key) => hasValue(vehicle.swEquipment?.[key]));
      if (!vehicle.swEquipment || !hasAllSw) {
        vehicle.swEquipment = defaults.swEquipment;
        changed = true;
      }
      if (!vehicle.serials || !vehicle.serials.ws) {
        vehicle.serials = defaults.serials;
        changed = true;
      }
      if (!vehicle.tasks || vehicle.tasks.length === 0) {
        vehicle.tasks = defaults.tasks;
        changed = true;
      }
      if (!vehicle.incidents || vehicle.incidents.length === 0) {
        vehicle.incidents = defaults.incidents;
        changed = true;
      }
      if (!vehicle.materials || vehicle.materials.length === 0) {
        vehicle.materials = defaults.materials;
        changed = true;
      }
      if (!vehicle.actionPlan || vehicle.actionPlan.length === 0) {
        vehicle.actionPlan = defaults.actionPlan;
        changed = true;
      }
      if (!vehicle.cannibalizations || vehicle.cannibalizations.length === 0) {
        vehicle.cannibalizations = defaults.cannibalizations;
        changed = true;
      }
      if (changed) {
        await vehicle.save();
      }
    });

    await Promise.all(updates);
    return res.json({ created: createdCount, existing: existingVehicles.length });
  } catch (err) {
    return next(err);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ model: 1, tower: 1 });
    return res.json(vehicles);
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = { ...req.body, owner: req.user._id };
    if (!payload.tower && payload.model) {
      payload.tower = buildTowerFromModel(payload.model);
    }
    const vehicle = await Vehicle.create(payload);
    return res.status(201).json(vehicle);
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOne({
      _id: req.params.id,
      owner: req.user._id
    });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    return res.json(vehicle);
  } catch (err) {
    return next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const updates = {
      model: req.body.model,
      tower: req.body.tower,
      location: req.body.location,
      status: req.body.status,
      swInstalled: req.body.swInstalled,
      incidentsRemaining: req.body.incidentsRemaining,
      carWeek: req.body.carWeek,
      updatedBy: resolveUpdatedBy(req.user),
      swEquipment: req.body.swEquipment,
      serials: req.body.serials
    };
    if (!updates.tower && updates.model) {
      updates.tower = buildTowerFromModel(updates.model);
    }

    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    return res.json(vehicle);
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/items", async (req, res, next) => {
  try {
    const { type, item } = req.body;
    const field = ITEM_FIELDS[type];
    if (!field) {
      return res.status(400).json({ message: "Invalid item type" });
    }
    const itemWithMeta = { ...item, updatedBy: resolveUpdatedBy(req.user) };
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $push: { [field]: itemWithMeta } },
      { new: true, runValidators: true }
    );
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    return res.json(vehicle[field][vehicle[field].length - 1]);
  } catch (err) {
    return next(err);
  }
});

router.put("/:id/items/:itemId", async (req, res, next) => {
  try {
    const { type, item } = req.body;
    const field = ITEM_FIELDS[type];
    if (!field) {
      return res.status(400).json({ message: "Invalid item type" });
    }
    const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const entry = vehicle[field].id(req.params.itemId);
    if (!entry) {
      return res.status(404).json({ message: "Item not found" });
    }
    Object.assign(entry, item);
    entry.updatedBy = resolveUpdatedBy(req.user);
    await vehicle.save();
    return res.json(entry);
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/items/:itemId/photos", upload.array("photos", 20), async (req, res, next) => {
  try {
    const type = (req.body.type || "").toLowerCase();
    if (!["task", "incident"].includes(type)) {
      return res.status(400).json({ message: "Invalid item type" });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Missing files" });
    }
    const field = ITEM_FIELDS[type];
    const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const entry = vehicle[field].id(req.params.itemId);
    if (!entry) {
      return res.status(404).json({ message: "Item not found" });
    }

    let comments = [];
    if (req.body.comments) {
      try {
        const parsed = JSON.parse(req.body.comments);
        if (Array.isArray(parsed)) comments = parsed;
      } catch (err) {
        comments = [];
      }
    }
    const fallbackComment = req.body.comment || "";
    const uploadedBy = resolveUpdatedBy(req.user);

    const photos = req.files.map((file, index) => ({
      originalName: file.originalname,
      filename: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      url: `/api/files/${file.filename}`,
      comment: comments[index] || fallbackComment || "",
      uploadedBy
    }));

    entry.photos = [...(entry.photos || []), ...photos];
    entry.updatedBy = uploadedBy;
    await vehicle.save();
    return res.status(201).json(entry);
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id/items/:itemId/photos/:photoId", async (req, res, next) => {
  try {
    const type = (req.query.type || "").toLowerCase();
    if (!["task", "incident"].includes(type)) {
      return res.status(400).json({ message: "Invalid item type" });
    }
    const field = ITEM_FIELDS[type];
    const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const entry = vehicle[field].id(req.params.itemId);
    if (!entry) {
      return res.status(404).json({ message: "Item not found" });
    }
    const photo = entry.photos?.id(req.params.photoId);
    if (!photo) {
      return res.status(404).json({ message: "Photo not found" });
    }
    photo.deleteOne();
    entry.updatedBy = resolveUpdatedBy(req.user);
    await vehicle.save();
    return res.json(entry);
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/files", upload.single("file"), async (req, res, next) => {
  try {
    const type = (req.body.type || req.query.type || "").toLowerCase();
    if (!["it", "atr"].includes(type)) {
      return res.status(400).json({ message: "Invalid document type" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Missing file" });
    }
    const now = new Date();
    const fileDoc = {
      type,
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/api/files/${req.file.filename}`,
      uploadedBy: resolveUpdatedBy(req.user),
      createdAt: now,
      updatedAt: now
    };
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $push: { documents: fileDoc } },
      { new: true, runValidators: true }
    );
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const saved = vehicle.documents[vehicle.documents.length - 1];
    return res.status(201).json(saved);
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id/files/:docId", async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const doc = vehicle.documents.id(req.params.docId);
    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }
    const filePath = path.join(uploadsDir, doc.filename);
    doc.deleteOne();
    await vehicle.save();
    fs.unlink(filePath, () => {});
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post("/import", importUpload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Missing file" });
    }

    const originalName = (req.file.originalname || "").toLowerCase();
    const allowedExt = [".xlsx", ".xls", ".csv"];
    if (!allowedExt.some((ext) => originalName.endsWith(ext))) {
      return res.status(400).json({ message: "Formato no soportado. Usa .xlsx, .xls o .csv" });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors = [];

    const requestedSheets = (req.body?.sheets || "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
    const sheetNames =
      requestedSheets.length > 0
        ? workbook.SheetNames.filter((name) => requestedSheets.includes(name))
        : workbook.SheetNames;
    if (requestedSheets.length > 0 && sheetNames.length === 0) {
      return res.status(400).json({
        message: "No se encontraron las hojas solicitadas",
        availableSheets: workbook.SheetNames
      });
    }

    for (const sheetName of sheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
      if (!rows.length) continue;
      const headerRowIndex = findHeaderRowIndex(rows);
      const headers = rows[headerRowIndex] || [];
      if (headers.length === 0 || headers.every((cell) => isEmptyValue(cell))) {
        errors.push({
          sheet: sheetName,
          row: headerRowIndex + 1,
          message: "No se detectaron encabezados en la hoja"
        });
        skipped += rows.length - 1;
        continue;
      }
      const headerMap = buildHeaderMap(headers);

      for (let i = headerRowIndex + 1; i < rows.length; i += 1) {
        const row = rows[i];
        if (!row || row.length === 0) continue;
        const model = extractModelFromRow(row, headerMap);
        if (!model) {
          skipped += 1;
          errors.push({
            sheet: sheetName,
            row: i + 1,
            message: "No se encontro un modelo (VCI/VCZ) en la fila"
          });
          continue;
        }

        const updates = mapRowToUpdates(row, headerMap);
        updates.updatedBy = resolveUpdatedBy(req.user);

        if (Object.keys(updates).length <= 1) {
          skipped += 1;
          errors.push({
            sheet: sheetName,
            row: i + 1,
            message: "Fila sin datos actualizables"
          });
          continue;
        }

        const existing = await Vehicle.findOne({ owner: req.user._id, model });
        if (existing) {
          Object.entries(updates).forEach(([path, value]) => {
            existing.set(path, value);
          });
          await existing.save();
          updated += 1;
        } else {
          await Vehicle.create({ owner: req.user._id, model, ...updates });
          created += 1;
        }
      }
    }

    return res.json({ created, updated, skipped, errors });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id
    });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    return res.json({ message: "Vehicle deleted" });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
