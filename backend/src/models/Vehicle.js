const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    status: { type: String, default: "Abierta" },
    dueDate: { type: Date },
    notes: { type: String, trim: true },
    photos: [
      {
        originalName: { type: String, trim: true },
        filename: { type: String, trim: true },
        mimeType: { type: String, trim: true },
        size: { type: Number, default: 0 },
        url: { type: String, trim: true },
        comment: { type: String, trim: true },
        uploadedBy: { type: String, default: "F. Sanchez" }
      }
    ],
    updatedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    status: { type: String, default: "Abierta" },
    dueDate: { type: Date },
    notes: { type: String, trim: true },
    photos: [
      {
        originalName: { type: String, trim: true },
        filename: { type: String, trim: true },
        mimeType: { type: String, trim: true },
        size: { type: Number, default: 0 },
        url: { type: String, trim: true },
        comment: { type: String, trim: true },
        uploadedBy: { type: String, default: "F. Sanchez" }
      }
    ],
    updatedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const materialSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true },
    title: { type: String, trim: true },
    week: { type: String, trim: true },
    partNumber: { type: String, trim: true },
    material: { type: String, trim: true },
    quantity: { type: Number, default: 0 },
    requestDate: { type: Date },
    receiptDate: { type: Date },
    description: { type: String, trim: true },
    status: { type: String, default: "Pedido" },
    etaDate: { type: Date },
    notes: { type: String, trim: true },
    updatedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const actionPlanSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    status: { type: String, default: "Abierta" },
    date: { type: Date },
    notes: { type: String, trim: true },
    updatedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const cannibalizationSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    status: { type: String, default: "Abierta" },
    etaDate: { type: Date },
    fromSerial: { type: String, trim: true },
    toSerial: { type: String, trim: true },
    notes: { type: String, trim: true },
    updatedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const documentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["it", "atr"], required: true },
    originalName: { type: String, required: true, trim: true },
    filename: { type: String, required: true, trim: true },
    mimeType: { type: String, trim: true },
    size: { type: Number, default: 0 },
    url: { type: String, required: true, trim: true },
    uploadedBy: { type: String, default: "F. Sanchez" }
  },
  { timestamps: true }
);

const vehicleSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    model: {
      type: String,
      validate: {
        validator: (value) => {
          if (!value) return true;
          const text = String(value).toUpperCase().trim();
          const match = text.match(/^VC[IZ]\s*(\d{1,4})([A-Z0-9 _.-]*)$/);
          if (!match) return false;
          const number = Number(match[1]);
          return number >= 1 && number <= 1000;
        },
        message: "Model must be VCI/VCZ followed by 1-1000 (variants allowed)"
      }
    },
    tower: { type: String, trim: true },
    location: { type: String, default: "Sevilla" },
    status: { type: String, default: "Semi-Operacional" },
    swInstalled: { type: String, default: "0.17.4" },
    incidentsRemaining: { type: Number, default: 4 },
    carWeek: { type: String, default: "CW48" },
    updatedBy: { type: String, default: "F. Sanchez" },
    swEquipment: {
      mcu: { type: String, default: "1.15.4" },
      soMcu: { type: String, default: "1.00" },
      pdu: { type: String, default: "1.15.4" },
      pcu: { type: String, default: "1.15.4" },
      wcu: { type: String, default: "1.17" },
      panels: { type: String, default: "1.00" },
      ccp: { type: String, default: "1.00" },
      gcp: { type: String, default: "1.00" },
      msu: { type: String, default: "1.00" },
      sps: { type: String, default: "1.00" },
      sgs: { type: String, default: "1.00" },
      bmPcu: { type: String, default: "1.00" },
      bmSgs: { type: String, default: "1.00" },
      bmSps: { type: String, default: "1.00" },
      eos: { type: String, default: "1.17" }
    },
    serials: {
      tower: { type: String, default: "-" },
      ws: { type: String, default: "2410557280001" },
      mcu: { type: String, default: "32" },
      pcu: { type: String, default: "-" },
      eos: { type: String, default: "-" }
    },
    tasks: [taskSchema],
    incidents: [incidentSchema],
    materials: [materialSchema],
    actionPlan: [actionPlanSchema],
    cannibalizations: [cannibalizationSchema],
    documents: [documentSchema]
  },
  { timestamps: true }
);

vehicleSchema.path("model").validate(function () {
  return Boolean(this.model || this.tower);
}, "Model or tower is required");

module.exports = mongoose.model("Vehicle", vehicleSchema);
