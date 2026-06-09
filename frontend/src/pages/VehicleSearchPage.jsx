import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx-js-style";
import client from "../api/client.js";

const VehicleSearchPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const vehicleOptions = [
    "VCI01",
    "VCI02",
    "VCI03",
    "VCI04",
    "VCI05",
    "VCI06",
    "VCI07",
    "VCI08",
    "VCI09",
    "VCI10",
    "VCI11",
    "VCI12",
    "VCI13",
    "VCI14",
    "VCI15",
    "VCI16",
    "VCI17",
    "VCI18",
    "VCI19",
    "VCI20",
    "VCI21",
    "VCI22",
    "VCI23",
    "VCI24",
    "VCI25",
    "VCI26",
    "VCI27",
    "VCI28",
    "VCI29",
    "VCI30",
    "VCI31",
    "VCI32",
    "VCI33",
    "VCI34",
    "VCI35",
    "VCI36",
    "VCI37",
    "VCI38",
    "VCI39",
    "VCI40",
    "VCI41",
    "VCI42",
    "VCI43",
    "VCI44",
    "VCI45",
    "VCI46",
    "VCI47",
    "VCI48",
    "VCI49",
    "VCI50",
    "VCZ01",
    "VCZ02",
    "VCZ03",
    "VCZ04",
    "VCZ05",
    "VCZ06",
    "VCZ07",
    "VCZ08",
    "VCZ09",
    "VCZ10",
    "VCZ11",
    "VCZ12",
    "VCZ13",
    "VCZ14",
    "VCZ15",
    "VCZ16",
    "VCZ17",
    "VCZ18",
    "VCZ19",
    "VCZ20",
    "VCZ21",
    "VCZ22",
    "VCZ23",
    "VCZ24",
    "VCZ25",
    "VCZ26",
    "VCZ27",
    "VCZ28",
    "VCZ29",
    "VCZ30",
    "VCZ31",
    "VCZ32",
    "VCZ33",
    "VCZ34",
    "VCZ35",
    "VCZ36",
    "VCZ37",
    "VCZ38",
    "VCZ39",
    "VCZ40",
    "VCZ41",
    "VCZ42",
    "VCZ43",
    "VCZ44",
    "VCZ45",
    "VCZ46",
    "VCZ47",
    "VCZ48",
    "VCZ49",
    "VCZ50"
  ];
  const vciOptions = vehicleOptions.filter((option) => option.startsWith("VCI"));
  const vczOptions = vehicleOptions.filter((option) => option.startsWith("VCZ"));
  const [form, setForm] = useState({ model: "", tower: "" });
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Estado");
  const [locationFilter, setLocationFilter] = useState("Ubicacion");
  const [vehicleFilter, setVehicleFilter] = useState("Vehiculo");
  const [towerFilter, setTowerFilter] = useState("Torre");
  const [message, setMessage] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedExports, setSelectedExports] = useState([]);
  const [exportVehiclesOpen, setExportVehiclesOpen] = useState(false);
  const [exportSearch, setExportSearch] = useState("");
  const [exportVehicleFilter, setExportVehicleFilter] = useState("Vehiculo");
  const [exportLocationFilter, setExportLocationFilter] = useState("Ubicacion");
  const EXPORT_SECTIONS = [
    { key: "info", label: "Informacion gen" },
    { key: "task", label: "Tarea" },
    { key: "incident", label: "Incidenci" },
    { key: "material", label: "Material" },
    { key: "sw", label: "SW Equipo" },
    { key: "serials", label: "Seriado" },
    { key: "actionPlan", label: "Plan de acc" },
    { key: "cannibalization", label: "Canibalizaciones" },
    { key: "it", label: "IT" },
    { key: "atr", label: "ATR" }
  ];
  const [selectedSections, setSelectedSections] = useState(
    EXPORT_SECTIONS.map((section) => section.key)
  );
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const importInputRef = useRef(null);
  const bootstrappedRef = useRef(false);
  const [pageTitle, setPageTitle] = useState("VCI");
  const [showAddForm, setShowAddForm] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const modelPrefix = pageTitle.toUpperCase().startsWith("VCZ") ? "VCZ" : "VCI";
  const prefixOptions = modelPrefix === "VCZ" ? vczOptions : vciOptions;
  const prefixVehicles = vehicles.filter((vehicle) => vehicle.model?.startsWith(modelPrefix));
  const locationOptions = ["Madrid", "Sevilla", "Trubia", "Almeria", "Calatayud"];

  const fetchVehicles = async () => {
    try {
      const { data } = await client.get("/api/vehicles");
      setVehicles(data);
      if (Array.isArray(data) && data.length === 0 && !bootstrappedRef.current) {
        bootstrappedRef.current = true;
        await bootstrapVehicles();
        const retry = await client.get("/api/vehicles");
        setVehicles(retry.data);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
      } else {
        setError(err.response?.data?.message || err.message || "No se pudieron cargar los vehiculos");
      }
    }
  };

  const bootstrapVehicles = async () => {
    try {
      await client.post("/api/vehicles/bootstrap");
    } catch (err) {
      setMessage(err.response?.data?.message || err.message || "No se pudo cargar la flota");
    }
  };

  useEffect(() => {
    const load = async () => {
      await bootstrapVehicles();
      fetchVehicles();
    };
    load();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const modelFilter = params.get("model");
    if (modelFilter) {
      setPageTitle(modelFilter.toUpperCase());
    }
    setQuery("");
    setAppliedQuery("");
  }, [location.search]);

  useEffect(() => {
    setForm({ model: "", tower: "" });
  }, [modelPrefix]);

  useEffect(() => {
    setExportLocationFilter(locationFilter);
  }, [locationFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resolveModel = () => {
    const prefix = pageTitle.toUpperCase();
    const matched = vehicleOptions.find((option) => option.startsWith(prefix));
    return matched || vehicleOptions[0];
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.model.trim() && !form.tower.trim()) {
      setError("Indica un vehiculo o una torre");
      return;
    }
    try {
      await client.post("/api/vehicles", {
        model: form.model.trim() ? form.model.trim().toUpperCase() : "",
        tower: (form.tower || "").trim()
      });
      setForm({ model: "", tower: "" });
      setShowAddForm(false);
      fetchVehicles();
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.response?.data?.message || err.message || "Error al guardar");
    }
  };

  useEffect(() => {
    if (!showAddForm) {
      setError("");
    }
  }, [showAddForm]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleImportClick = () => {
    if (importInputRef && importInputRef.current) {
      importInputRef.current.click();
    }
  };

  const handleImportChange = async (event) => {
    const file = event.target.files?.[0] || null;
    if (!file || importing) return;
    setImporting(true);
    setImportResult(null);
    setMessage(`Importando ${file.name}...`);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await client.post("/api/vehicles/import", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      const created = data?.created ?? 0;
      const updated = data?.updated ?? 0;
      const skipped = data?.skipped ?? 0;
      setMessage(`Importacion completa. Creados: ${created}, Actualizados: ${updated}, Omitidos: ${skipped}`);
      setImportResult(data || null);
      fetchVehicles();
    } catch (err) {
      setMessage(err.response?.data?.message || err.message || "No se pudo importar el archivo");
      setImportResult(err.response?.data || null);
    } finally {
      setImporting(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };

  const getTowerNumber = (model) => {
    if (!model) return "-";
    const match = String(model).match(/(\d+)/);
    if (!match) return "-";
    const number = match[1].padStart(2, "0");
    const prefix = String(model).startsWith("VCZ") ? "W12" : "W30";
    return `${prefix}-${number}`;
  };

  const towerOptions = Array.from(
    new Set(
      vehicles
        .map((vehicle) => vehicle.tower || getTowerNumber(vehicle.model))
        .filter((tower) => tower && tower !== "-")
    )
  )
    .filter((tower) =>
      modelPrefix === "VCZ" ? tower.startsWith("W12") : tower.startsWith("W30")
    )
    .sort();

  const normalizeText = (value) =>
    (value || "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "");

  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesPrefix = !vehicle.model || vehicle.model.startsWith(modelPrefix);
    const queryValue = appliedQuery.trim().toLowerCase();
    const towerValue = getTowerNumber(vehicle.model).toLowerCase();
    const matchesQuery =
      !queryValue ||
      (vehicle.model || "").toLowerCase().includes(queryValue) ||
      towerValue.includes(queryValue) ||
      (vehicle.location || "").toLowerCase().includes(queryValue) ||
      (vehicle.status || "").toLowerCase().includes(queryValue);
    const statusFilterValue = normalizeText(statusFilter);
    const statusBucket =
      statusFilterValue === "cerrado"
        ? "cerrado"
        : statusFilterValue === "semioperacional"
          ? "semi"
          : statusFilterValue === "abierto"
            ? "abierto"
            : "";
    const matchesStatus = statusFilter === "Estado" || categorizeStatus(vehicle.status) === statusBucket;
    const matchesLocation =
      locationFilter === "Ubicacion" || vehicle.location === locationFilter;
    const matchesVehicle =
      vehicleFilter === "Vehiculo" || (vehicle.model || "") === vehicleFilter;
    const matchesTower =
      towerFilter === "Torre" || (vehicle.tower || getTowerNumber(vehicle.model)) === towerFilter;
    return matchesPrefix && matchesQuery && matchesStatus && matchesLocation && matchesVehicle && matchesTower;
  });

  const handleSearch = () => {
    setAppliedQuery(query);
  };

  const handleClearFilters = () => {
    setQuery("");
    setAppliedQuery("");
    setStatusFilter("Estado");
    setLocationFilter("Ubicacion");
    setVehicleFilter("Vehiculo");
    setTowerFilter("Torre");
    setSelectedExports([]);
    setExportSearch("");
  };

  const getSwDisplay = (vehicle) => {
    const model = vehicle?.model || "";
    if (model.startsWith("VCZ")) {
      return "1.15.4";
    }
    return vehicle?.swInstalled || "-";
  };

  const formatDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleDateString();
  };

  const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })}`;
  };

  const getRemainingIncidents = (vehicleData) => {
    const incidents = vehicleData?.incidents || [];
    const remaining = incidents.filter((incident) => {
      const status = (incident.status || "").toLowerCase();
      return !status.includes("cerrad");
    });
    return remaining.length;
  };

  const getOpenIncidents = (vehicleData) => {
    if (Array.isArray(vehicleData?.incidents)) {
      return vehicleData.incidents.filter((incident) => {
        const status = (incident.status || "").toLowerCase();
        return !status.includes("cerrad");
      }).length;
    }
    if (Number.isFinite(vehicleData?.incidentsRemaining)) {
      return vehicleData.incidentsRemaining;
    }
    return 0;
  };

  function categorizeStatus(rawStatus) {
    const value = normalizeText(rawStatus);
    if (!value) return "abierto";
    if (value.includes("semi")) return "semi";
    if (
      value.includes("abiert") ||
      value.includes("bloquead") ||
      value.includes("falta") ||
      value.includes("noinstalad")
    ) {
      return "abierto";
    }
    if (
      value.includes("cerrad") ||
      value.includes("complet") ||
      value.includes("operacional") ||
      value.includes("operational")
    ) {
      return "cerrado";
    }
    return "abierto";
  }

  const getStatusLabel = (rawStatus) => {
    const bucket = categorizeStatus(rawStatus);
    if (bucket === "cerrado") return "Cerrado";
    if (bucket === "semi") return "Semi-operacional";
    return "Abierto";
  };

  const stats = prefixVehicles.reduce(
    (acc, vehicle) => {
      acc.total += 1;
      const bucket = categorizeStatus(vehicle.status);
      if (bucket === "cerrado") acc.cerrados += 1;
      if (bucket === "abierto") acc.abiertos += 1;
      if (bucket === "semi") acc.semi += 1;
      acc.incidencias += getOpenIncidents(vehicle);
      return acc;
    },
    { total: 0, cerrados: 0, abiertos: 0, semi: 0, incidencias: 0 }
  );

  const getStatusClass = (status) => {
    const bucket = categorizeStatus(status);
    if (bucket === "cerrado") return "status-ok";
    if (bucket === "abierto") return "status-bad";
    if (bucket === "semi") return "status-warn";
    return "status-neutral";
  };

  const handleExport = () => {
    if (filteredVehicles.length === 0) {
      setMessage("No hay datos para exportar");
      return;
    }
    if (selectedExports.length === 0) {
      setMessage("Selecciona al menos un vehiculo");
      return;
    }
    if (selectedSections.length === 0) {
      setMessage("Selecciona al menos una seccion");
      return;
    }
    const exportVehicles = filteredVehicles.filter((vehicle) =>
      selectedExports.includes(vehicle._id)
    );
    const loadVehicles = async () => {
      try {
        const detailResponses = await Promise.all(
          exportVehicles.map((vehicle) => client.get(`/api/vehicles/${vehicle._id}`))
        );
        const detailedVehicles = detailResponses.map((response) => response.data);
        const sheets = {};
        const ensureSheet = (key, label, columns) => {
          if (!sheets[key]) {
            sheets[key] = {
              label,
              columns: ["Vehiculo", ...columns],
              rows: []
            };
          }
          return sheets[key];
        };

        detailedVehicles.forEach((vehicle) => {
          const vehicleLabel = vehicle?.model || "-";
          if (selectedSections.includes("info")) {
            const sheet = ensureSheet("info", "Informacion general", [
              "Torre",
              "Estado",
              "Ubicacion",
              "SW instalado",
              "Incidencias restantes",
              "CAR",
              "Actualizado por",
              "Fecha de modificacion"
            ]);
            sheet.rows.push([
              vehicleLabel,
              getTowerNumber(vehicle?.model),
              vehicle?.status || "-",
              vehicle?.location || "-",
              getSwDisplay(vehicle),
              String(getRemainingIncidents(vehicle)),
              vehicle?.carWeek || "-",
              vehicle?.updatedBy || "-",
                formatDateTime(vehicle?.updatedAt)
            ]);
          }

          if (selectedSections.includes("sw")) {
            const sheet = ensureSheet("sw", "SW equipo", [
              "SW MCU",
              "SO MCU",
              "SW PDU",
              "SW PCU",
              "SW WCU",
              "SW CCP",
              "SW GCP",
              "SW MSU",
              "SW SPS",
              "SW SGS",
              "BM PCU",
              "BM SGS",
              "BM SPS",
              "SW EOS"
            ]);
            sheet.rows.push([
              vehicleLabel,
              vehicle?.swEquipment?.mcu || "-",
              vehicle?.swEquipment?.soMcu || "-",
              vehicle?.swEquipment?.pdu || "-",
              vehicle?.swEquipment?.pcu || "-",
              vehicle?.swEquipment?.wcu || "-",
              vehicle?.swEquipment?.ccp || vehicle?.swEquipment?.panels || "-",
              vehicle?.swEquipment?.gcp || "-",
              vehicle?.swEquipment?.msu || "-",
              vehicle?.swEquipment?.sps || "-",
              vehicle?.swEquipment?.sgs || "-",
              vehicle?.swEquipment?.bmPcu || "-",
              vehicle?.swEquipment?.bmSgs || "-",
              vehicle?.swEquipment?.bmSps || "-",
              vehicle?.swEquipment?.eos || "-"
            ]);
          }

          if (selectedSections.includes("serials")) {
            const sheet = ensureSheet("serials", "Seriado", [
              "SN WS",
              "SN MCU",
              "SN PCU",
              "SN EOS"
            ]);
            sheet.rows.push([
              vehicleLabel,
              vehicle?.serials?.ws || "-",
              vehicle?.serials?.mcu || "-",
              vehicle?.serials?.pcu || "-",
              vehicle?.serials?.eos || "-"
            ]);
          }

          if (selectedSections.includes("task")) {
            const sheet = ensureSheet("task", "Tareas", [
              "Titulo",
              "Estado",
              "Fecha prevista",
              "Comentario",
              "Actualizado por",
              "Actualizado"
            ]);
            (vehicle?.tasks || []).forEach((item) => {
              sheet.rows.push([
                vehicleLabel,
                item.title || "-",
                item.status || "-",
                formatDate(item.dueDate),
                item.notes || "-",
                item.updatedBy || "-",
                formatDateTime(item.updatedAt || item.createdAt)
              ]);
            });
          }

          if (selectedSections.includes("incident")) {
            const sheet = ensureSheet("incident", "Incidencias", [
              "Codigo",
              "Titulo",
              "Estado",
              "Fecha prevista",
              "Comentario",
              "Actualizado por",
              "Actualizado"
            ]);
            (vehicle?.incidents || []).forEach((item) => {
              sheet.rows.push([
                vehicleLabel,
                item.code || "-",
                item.title || "-",
                item.status || "-",
                formatDate(item.dueDate),
                item.notes || "-",
                item.updatedBy || "-",
                formatDateTime(item.updatedAt || item.createdAt)
              ]);
            });
          }

          if (selectedSections.includes("material")) {
            const sheet = ensureSheet("material", "Material", [
              "Semana",
              "PN",
              "Material",
              "Cantidad",
              "Fecha solicitud",
              "Fecha recepcion",
              "Estado",
              "Comentario",
              "Actualizado por",
              "Actualizado"
            ]);
            (vehicle?.materials || []).forEach((item) => {
              sheet.rows.push([
                vehicleLabel,
                item.week || "-",
                item.partNumber || item.code || "-",
                item.material || "-",
                item.quantity ?? "-",
                formatDate(item.requestDate),
                formatDate(item.receiptDate),
                item.status || "-",
                item.description || item.notes || "-",
                item.updatedBy || "-",
                formatDateTime(item.updatedAt || item.createdAt)
              ]);
            });
          }

          if (selectedSections.includes("actionPlan")) {
            const sheet = ensureSheet("actionPlan", "Plan de accion", [
              "Accion",
              "Estado",
              "Fecha",
              "Comentario",
              "Actualizado por",
              "Actualizado"
            ]);
            (vehicle?.actionPlan || []).forEach((item) => {
              sheet.rows.push([
                vehicleLabel,
                item.title || "-",
                item.status || "-",
                formatDate(item.date),
                item.notes || "-",
                item.updatedBy || "-",
                formatDateTime(item.updatedAt || item.createdAt)
              ]);
            });
          }

          if (selectedSections.includes("cannibalization")) {
            const sheet = ensureSheet("cannibalization", "Canibalizaciones", [
              "Codigo",
              "Titulo",
              "Estado",
              "Fecha prevista llegada",
              "SN POST",
              "SN PRE",
              "Comentario",
              "Actualizado por",
              "Actualizado"
            ]);
            (vehicle?.cannibalizations || []).forEach((item) => {
              sheet.rows.push([
                vehicleLabel,
                item.code || "-",
                item.title || "-",
                item.status || "-",
                formatDate(item.etaDate),
                item.fromSerial || "-",
                item.toSerial || "-",
                item.notes || "-",
                item.updatedBy || "-",
                formatDateTime(item.updatedAt || item.createdAt)
              ]);
            });
          }

          const docs = vehicle?.documents || [];
          if (selectedSections.includes("it")) {
            const sheet = ensureSheet("it", "IT", [
              "Nombre",
              "URL",
              "Tamano",
              "Subido por",
              "Fecha"
            ]);
            docs
              .filter((doc) => doc.type === "it")
              .forEach((doc) => {
                sheet.rows.push([
                  vehicleLabel,
                  doc.originalName || "Documento",
                  `${client.defaults.baseURL}${doc.url}`,
                  doc.size || "-",
                  doc.uploadedBy || "-",
                  formatDateTime(doc.updatedAt || doc.createdAt)
                ]);
              });
          }

          if (selectedSections.includes("atr")) {
            const sheet = ensureSheet("atr", "ATR", [
              "Nombre",
              "URL",
              "Tamano",
              "Subido por",
              "Fecha"
            ]);
            docs
              .filter((doc) => doc.type === "atr")
              .forEach((doc) => {
                sheet.rows.push([
                  vehicleLabel,
                  doc.originalName || "Documento",
                  `${client.defaults.baseURL}${doc.url}`,
                  doc.size || "-",
                  doc.uploadedBy || "-",
                  formatDateTime(doc.updatedAt || doc.createdAt)
                ]);
              });
          }
        });

        const sectionHeaderStyle = {
          font: { bold: true, sz: 12, color: { rgb: "FFFFFF" } },
          fill: { patternType: "solid", fgColor: { rgb: "1F2630" } },
          alignment: { vertical: "center", horizontal: "left" }
        };

        const columnHeaderStyle = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { patternType: "solid", fgColor: { rgb: "3A4654" } },
          alignment: { vertical: "center", horizontal: "center" },
          border: {
            top: { style: "thin", color: { rgb: "5E6A78" } },
            bottom: { style: "thin", color: { rgb: "5E6A78" } }
          }
        };

        const dataStyle = {
          alignment: { vertical: "center", horizontal: "left", wrapText: true }
        };

        const buildSheet = (sheetData) => {
          const rows = [[sheetData.label], sheetData.columns, ...sheetData.rows];
          const maxCols = sheetData.columns.length;
          const worksheet = XLSX.utils.aoa_to_sheet(rows);
          worksheet["!merges"] = [
            {
              s: { r: 0, c: 0 },
              e: { r: 0, c: Math.max(0, maxCols - 1) }
            }
          ];
          for (let colIndex = 0; colIndex < maxCols; colIndex += 1) {
            const titleCell = XLSX.utils.encode_cell({ r: 0, c: colIndex });
            if (worksheet[titleCell]) {
              worksheet[titleCell].s = sectionHeaderStyle;
            }
            const headerCell = XLSX.utils.encode_cell({ r: 1, c: colIndex });
            if (worksheet[headerCell]) {
              worksheet[headerCell].s = columnHeaderStyle;
            }
          }
          for (let rowIndex = 2; rowIndex < rows.length; rowIndex += 1) {
            for (let colIndex = 0; colIndex < maxCols; colIndex += 1) {
              const cellRef = XLSX.utils.encode_cell({ r: rowIndex, c: colIndex });
              if (worksheet[cellRef]) {
                worksheet[cellRef].s = dataStyle;
              }
            }
          }
          const colWidths = sheetData.columns.map((_, idx) => {
            let maxLen = 12;
            rows.forEach((row) => {
              const value = row[idx];
              if (value) {
                maxLen = Math.max(maxLen, String(value).length);
              }
            });
            return { wch: Math.min(maxLen + 2, 42) };
          });
          worksheet["!cols"] = colWidths;
          return worksheet;
        };

        const workbook = XLSX.utils.book_new();
        const orderedSections = [
          "info",
          "sw",
          "serials",
          "task",
          "incident",
          "material",
          "actionPlan",
          "cannibalization",
          "it",
          "atr"
        ];
        orderedSections.forEach((sectionKey) => {
          const sheetData = sheets[sectionKey];
          if (!sheetData) return;
          const worksheet = buildSheet(sheetData);
          XLSX.utils.book_append_sheet(workbook, worksheet, sheetData.label);
        });
        XLSX.writeFile(workbook, "programavcr8x8-por-seccion.xlsx");
        setExportOpen(false);
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }
        setMessage(err.response?.data?.message || err.message || "No se pudo exportar");
      }
    };
    loadVehicles();
  };

  const toggleExportSelection = (vehicleId) => {
    setSelectedExports((prev) =>
      prev.includes(vehicleId) ? prev.filter((id) => id !== vehicleId) : [...prev, vehicleId]
    );
  };

  const handleSelectAllExports = () => {
    setSelectedExports(exportFilteredVehicles.map((vehicle) => vehicle._id));
  };

  const handleClearExportSelection = () => {
    setSelectedExports([]);
  };

  const toggleSectionSelection = (sectionKey) => {
    setSelectedSections((prev) =>
      prev.includes(sectionKey) ? prev.filter((key) => key !== sectionKey) : [...prev, sectionKey]
    );
  };

  const handleSelectAllSections = () => {
    setSelectedSections(EXPORT_SECTIONS.map((section) => section.key));
  };

  const handleClearSections = () => {
    setSelectedSections([]);
  };

  const selectedCount = selectedExports.length;
  const exportFilteredVehicles = filteredVehicles.filter((vehicle) => {
    if (exportVehicleFilter !== "Vehiculo" && vehicle.model !== exportVehicleFilter) {
      return false;
    }
    if (exportLocationFilter !== "Ubicacion" && vehicle.location !== exportLocationFilter) {
      return false;
    }
    const searchValue = exportSearch.trim().toLowerCase();
    if (!searchValue) return true;
    const towerValue = getTowerNumber(vehicle.model).toLowerCase();
    return (
      (vehicle.model || "").toLowerCase().includes(searchValue) ||
      towerValue.includes(searchValue) ||
      (vehicle.location || "").toLowerCase().includes(searchValue) ||
      (vehicle.status || "").toLowerCase().includes(searchValue)
    );
  });

  return (
    <div className="app-shell theme-dashboard">
      <div className="page-title">{pageTitle}</div>
      <header className="topbar topbar-actions">
        <Link className="button ghost" to="/">
          Inicio
        </Link>
        <div className="topbar-buttons">
          <input
            ref={importInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleImportChange}
          />
          <button className="button ghost" type="button" onClick={handleImportClick} disabled={importing}>
            {importing ? "Importando..." : "Importar datos"}
          </button>
          <button className="button ghost" onClick={handleLogout}>
            Salir
          </button>
        </div>
      </header>

      <main className="page-content">
        <section className="stats-bar">
          <div className="stat-card">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total vehiculos</span>
          </div>
          <div className="stat-card accent">
            <span className="stat-value">{stats.cerrados}</span>
            <span className="stat-label">Cerrados</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.abiertos}</span>
            <span className="stat-label">Abiertos</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.semi}</span>
            <span className="stat-label">Semi-operacional</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.incidencias}</span>
            <span className="stat-label">Incidencias abiertas</span>
          </div>
        </section>

        <section className="panel filter-panel">
          <div className="filter-bar">
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>Estado</option>
              <option>Abierto</option>
              <option>Semi-Operacional</option>
              <option>Cerrado</option>
            </select>
            <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
              <option>Ubicacion</option>
              {locationOptions.map((locationName) => (
                <option key={locationName} value={locationName}>
                  {locationName}
                </option>
              ))}
            </select>
            <select value={vehicleFilter} onChange={(event) => setVehicleFilter(event.target.value)}>
              <option>{`Vehiculo (${prefixVehicles.length})`}</option>
              {prefixVehicles.map((vehicle) => (
                <option key={vehicle._id} value={vehicle.model}>
                  {`${vehicle.model} · ${getTowerNumber(vehicle.model)} · ${
                    vehicle.location || "-"
                  }`}
                </option>
              ))}
            </select>
            <select value={towerFilter} onChange={(event) => setTowerFilter(event.target.value)}>
              <option>Torre</option>
              {towerOptions.map((tower) => (
                <option key={tower} value={tower}>
                  {tower}
                </option>
              ))}
            </select>
            <input
              className="filter-search"
              placeholder="Buscar vehiculo/torre"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="button" type="button" onClick={handleSearch}>
              Buscar
            </button>
            <button className="button" type="button" onClick={handleClearFilters}>
              Limpiar
            </button>
          </div>
          <div className="export-bar">
            <div className="export-dropdown">
              <button
                className="button"
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
              >
                Extraer datos
              </button>
              {exportOpen && (
                <div className="export-panel">
                  <div className="export-header">
                    <span>Vehiculos ({selectedCount}/{filteredVehicles.length})</span>
                    <div className="export-actions">
                      <button className="button ghost" type="button" onClick={handleSelectAllExports}>
                        Seleccionar todos
                      </button>
                      <button className="button ghost" type="button" onClick={handleClearExportSelection}>
                        Limpiar
                      </button>
                    </div>
                  </div>
                  <div className="export-sections">
                    <div className="export-sections-header">
                      <span>Secciones</span>
                      <div className="export-actions">
                        <button className="button ghost" type="button" onClick={handleSelectAllSections}>
                          Todo
                        </button>
                        <button className="button ghost" type="button" onClick={handleClearSections}>
                          Limpiar
                        </button>
                      </div>
                    </div>
                    <div className="export-section-grid">
                      {EXPORT_SECTIONS.map((section) => (
                        <button
                          key={section.key}
                          type="button"
                          className={`export-section-pill ${
                            selectedSections.includes(section.key) ? "active" : ""
                          }`}
                          onClick={() => toggleSectionSelection(section.key)}
                        >
                          {section.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="export-vehicles">
                    <button
                      className="export-vehicles-toggle"
                      type="button"
                      onClick={() => setExportVehiclesOpen((prev) => !prev)}
                    >
                      Vehiculos ({selectedCount}/{filteredVehicles.length})
                    </button>
                    {exportVehiclesOpen && (
                      <div className="export-vehicles-panel">
                        <div className="export-header">
                          <span>Vehiculos</span>
                          <div className="export-actions">
                            <button
                              className="button ghost"
                              type="button"
                              onClick={handleSelectAllExports}
                            >
                              Seleccionar todos
                            </button>
                            <button
                              className="button ghost"
                              type="button"
                              onClick={handleClearExportSelection}
                            >
                              Limpiar
                            </button>
                          </div>
                        </div>
                        {filteredVehicles.length === 0 ? (
                          <p className="error">No hay vehiculos para exportar.</p>
                        ) : (
                          <div className="export-list">
                            <input
                              className="export-search"
                              placeholder="Buscar vehiculo o torre"
                              value={exportSearch}
                              onChange={(event) => setExportSearch(event.target.value)}
                            />
                            <div className="export-filters">
                              <select
                                value={exportVehicleFilter}
                                onChange={(event) => setExportVehicleFilter(event.target.value)}
                              >
                                <option>Vehiculo</option>
                                {filteredVehicles.map((vehicle) => (
                                  <option key={vehicle._id} value={vehicle.model}>
                                    {vehicle.model}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={exportLocationFilter}
                                onChange={(event) => setExportLocationFilter(event.target.value)}
                              >
                                <option>Ubicacion</option>
                                {locationOptions.map((locationName) => (
                                  <option key={locationName} value={locationName}>
                                    {locationName}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {exportFilteredVehicles.length === 0 && (
                              <p className="error">No hay resultados.</p>
                            )}
                            {exportFilteredVehicles.map((vehicle) => (
                              <label key={vehicle._id} className="export-item">
                                <input
                                  type="checkbox"
                                  checked={selectedExports.includes(vehicle._id)}
                                  onChange={() => toggleExportSelection(vehicle._id)}
                                />
                                <span className="export-main">{vehicle.model}</span>
                                <span className="export-meta">
                                  {vehicle.location || "-"} · {getTowerNumber(vehicle.model)} ·{" "}
                                  {vehicle.status || "-"} ·{" "}
                                  {getSwDisplay(vehicle)}
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="export-footer">
                    <button
                      className="button ghost"
                      type="button"
                      onClick={() => setExportOpen(false)}
                    >
                      Cerrar
                    </button>
                    <button className="button primary" type="button" onClick={handleExport}>
                      Exportar seleccion
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          {message && <p className="error">{message}</p>}
          {importResult?.errors?.length > 0 && (
            <div className="panel import-panel">
              <div className="import-header">Errores de importacion</div>
              <div className="import-list">
                {importResult.errors.slice(0, 50).map((item, index) => (
                  <div key={`${item.sheet}-${item.row}-${index}`} className="import-row">
                    {`Hoja: ${item.sheet} | Fila: ${item.row} | ${item.message}`}
                  </div>
                ))}
                {importResult.errors.length > 50 && (
                  <div className="import-row">
                    {`Se omitieron ${importResult.errors.length - 50} errores mas`}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="panel list-panel">
          <div className="list-header">
            <h2>{`Listado (${filteredVehicles.length})`}</h2>
            <button
              className="button primary"
              type="button"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setError("");
              }}
            >
              Agregar vehiculo
            </button>
          </div>
          {error && !showAddForm && <p className="error">{error}</p>}
            {showAddForm && (
              <form className="vehicle-add-form" onSubmit={handleSubmit}>
                <label>
                  Vehiculo
                  <input
                    name="model"
                    value={form.model}
                    onChange={handleChange}
                  />
                </label>
                <label>
                  Torre
                  <input
                    name="tower"
                    value={form.tower}
                    onChange={handleChange}
                  />
                </label>
                {error && <p className="error">{error}</p>}
                <button className="button primary" type="submit">
                  Guardar
                </button>
              </form>
            )}
          <div className="vehicle-table">
            <div className="vehicle-table-header">
              <span>Vehiculo</span>
              <span>Torre</span>
              <span>SN Torre</span>
              <span>SN MCU</span>
              <span>Ubicacion</span>
              <span>SW actual</span>
              <span className="col-center">Incidencias abiertas</span>
              <span className="col-center">Estado</span>
              <span className="col-center">Accion</span>
              <span>Ultima actualizacion</span>
            </div>
            {filteredVehicles.length === 0 && (
              <div className="vehicle-table-empty">No hay vehiculos cargados.</div>
            )}
            {filteredVehicles.map((vehicle) => (
              <div key={vehicle._id} className="vehicle-table-row">
                <span className="vehicle-model">{vehicle.model || "-"}</span>
                <span>{vehicle.tower || getTowerNumber(vehicle.model)}</span>
                <span>{vehicle.serials?.tower || "-"}</span>
                <span>{vehicle.serials?.mcu || "-"}</span>
                <span>{vehicle.location || "-"}</span>
                <span>{getSwDisplay(vehicle)}</span>
                <span className="col-center">{getOpenIncidents(vehicle)}</span>
                <span className={`status-pill col-center ${getStatusClass(vehicle.status)}`}>
                  {getStatusLabel(vehicle.status)}
                </span>
                <Link className="action-pill col-center" to={`/vehicles/${vehicle._id}`}>
                  Ver ficha
                </Link>
                <span>{formatDateTime(vehicle.updatedAt)}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div className="footerbar" />
    </div>
  );
};

export default VehicleSearchPage;



