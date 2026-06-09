const express = require("express");
const LogEntry = require("../models/LogEntry");
const Vehicle = require("../models/Vehicle");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { vehicleId } = req.query;
    const filter = { owner: req.user._id };
    if (vehicleId) {
      filter.vehicle = vehicleId;
    }
    const logs = await LogEntry.find(filter)
      .populate("vehicle", "model")
      .sort({ date: -1 });
    return res.json(logs);
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { vehicle: vehicleId } = req.body;
    const vehicle = await Vehicle.findOne({ _id: vehicleId, owner: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }
    const logEntry = await LogEntry.create({ ...req.body, owner: req.user._id });
    return res.status(201).json(logEntry);
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const logEntry = await LogEntry.findOne({
      _id: req.params.id,
      owner: req.user._id
    }).populate("vehicle", "model");
    if (!logEntry) {
      return res.status(404).json({ message: "Log not found" });
    }
    return res.json(logEntry);
  } catch (err) {
    return next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const logEntry = await LogEntry.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      req.body,
      { new: true }
    );
    if (!logEntry) {
      return res.status(404).json({ message: "Log not found" });
    }
    return res.json(logEntry);
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const logEntry = await LogEntry.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id
    });
    if (!logEntry) {
      return res.status(404).json({ message: "Log not found" });
    }
    return res.json({ message: "Log deleted" });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
