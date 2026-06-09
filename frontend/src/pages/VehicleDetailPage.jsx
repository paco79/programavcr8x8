import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as XLSX from "xlsx-js-style";
import client from "../api/client.js";

const TABS = [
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

const EMPTY_ITEM = {
  task: { title: "", status: "Abierta", dueDate: "", notes: "" },
  incident: { code: "", title: "", status: "Abierta", dueDate: "", notes: "" },
  material: {
    week: "",
    partNumber: "",
    material: "",
    quantity: "",
    requestDate: "",
    receiptDate: "",
    status: "Pedido",
    description: ""
  },
  actionPlan: { title: "", status: "Abierta", date: "", notes: "" },
  cannibalization: {
    code: "",
    title: "",
    status: "Abierta",
    etaDate: "",
    fromSerial: "",
    toSerial: "",
    notes: ""
  }
};

const VehicleDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(TABS[0].key);
  const [editMode, setEditMode] = useState(false);
  const [itemMode, setItemMode] = useState("");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const sectionTopRef = useRef(null);
  const [vehicleForm, setVehicleForm] = useState({
    model: "",
    tower: "",
    location: "",
    status: "",
    swInstalled: "",
    incidentsRemaining: 0,
    carWeek: "",
    updatedBy: "",
    swEquipment: {
      mcu: "",
      soMcu: "",
      pdu: "",
      pcu: "",
      wcu: "",
      panels: "",
      ccp: "",
      gcp: "",
      msu: "",
      sps: "",
      sgs: "",
      bmPcu: "",
      bmSgs: "",
      bmSps: "",
      eos: ""
    },
    serials: { tower: "", ws: "", mcu: "", pcu: "", eos: "" }
  });
  const [itemForm, setItemForm] = useState(EMPTY_ITEM.task);
  const [uploadFile, setUploadFile] = useState(null);
  const [towerEdited, setTowerEdited] = useState(false);
  const [docDragActive, setDocDragActive] = useState(false);
  const [photoDragActive, setPhotoDragActive] = useState(false);
  const [photoUploads, setPhotoUploads] = useState([]);
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [photoPreview, setPhotoPreview] = useState(null);
  const photoInputRef = useRef(null);
  const [photoBlobUrls, setPhotoBlobUrls] = useState({});

  const currentTab = useMemo(() => TABS.find((tab) => tab.key === activeTab), [activeTab]);

  const fetchVehicle = async () => {
    try {
      const { data } = await client.get(`/api/vehicles/${id}`);
      setVehicle(data);
      setVehicleForm(buildVehicleForm(data));
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
      } else {
        setError("No se pudo cargar el vehiculo");
      }
    }
  };

  const buildVehicleForm = (data) => ({
    model: data?.model || "",
    tower: data?.tower || "",
    location: data?.location || "",
    status: data?.status || "",
    swInstalled: data?.swInstalled || "",
    incidentsRemaining: data?.incidentsRemaining ?? 0,
    carWeek: data?.carWeek || "",
    updatedBy: data?.updatedBy || "",
    swEquipment: {
      mcu: data?.swEquipment?.mcu || "",
      soMcu: data?.swEquipment?.soMcu || "",
      pdu: data?.swEquipment?.pdu || "",
      pcu: data?.swEquipment?.pcu || "",
      wcu: data?.swEquipment?.wcu || "",
      panels: data?.swEquipment?.panels || "",
      ccp: data?.swEquipment?.ccp || data?.swEquipment?.panels || "",
      gcp: data?.swEquipment?.gcp || "",
      msu: data?.swEquipment?.msu || "",
      sps: data?.swEquipment?.sps || "",
      sgs: data?.swEquipment?.sgs || "",
      bmPcu: data?.swEquipment?.bmPcu || "",
      bmSgs: data?.swEquipment?.bmSgs || "",
      bmSps: data?.swEquipment?.bmSps || "",
      eos: data?.swEquipment?.eos || ""
    },
    serials: {
      tower: data?.serials?.tower || "",
      ws: data?.serials?.ws || "",
      mcu: data?.serials?.mcu || "",
      pcu: data?.serials?.pcu || "",
      eos: data?.serials?.eos || ""
    }
  });

  useEffect(() => {
    fetchVehicle();
  }, [id]);

  const itemsForTab = () => {
    if (!vehicle) return [];
    if (activeTab === "task") return vehicle.tasks || [];
    if (activeTab === "incident") return vehicle.incidents || [];
    if (activeTab === "material") return vehicle.materials || [];
    if (activeTab === "actionPlan") return vehicle.actionPlan || [];
    if (activeTab === "cannibalization") return vehicle.cannibalizations || [];
    if (activeTab === "it" || activeTab === "atr") {
      return (vehicle.documents || []).filter((doc) => doc.type === activeTab);
    }
    return [];
  };

  const getRowClass = (status, tabKey) => {
    if (!status) return "";
    const lower = status.toLowerCase();
    if (tabKey === "task" || tabKey === "incident") {
      if (lower.includes("cerrad")) return "green";
      if (lower.includes("abiert")) return "red";
      if (lower.includes("bloquead")) return "yellow";
      return "";
    }
    if (lower.includes("cerrad") || lower.includes("recibido")) return "green";
    if (lower.includes("falta")) return "red";
    if (lower.includes("pedido") || lower.includes("espera")) return "yellow";
    if (lower.includes("abiert") || lower.includes("bloquead")) return "red";
    return "";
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

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return "-";
    const units = ["B", "KB", "MB", "GB"];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex += 1;
    }
    return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
  };

  const formatDateInput = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().slice(0, 10);
  };

  const getTowerNumber = (model) => {
    if (!model) return "-";
    const match = String(model).match(/(\d+)/);
    if (!match) return "-";
    const number = match[1].padStart(2, "0");
    const prefix = String(model).startsWith("VCZ") ? "W12" : "W30";
    return `${prefix}-${number}`;
  };

  const getSwDisplay = (vehicleData) => {
    const model = vehicleData?.model || "";
    if (model.startsWith("VCZ")) {
      return "1.15.4";
    }
    return vehicleData?.swInstalled || "-";
  };

  const formatMaterialLabel = (item) => {
    const part = item?.partNumber || item?.code || "-";
    const week = item?.week || "-";
    const qty = item?.quantity ?? "-";
    return `Semana ${week} | PN ${part} | Cantidad ${qty}`;
  };

  const formatMaterialDates = (item) => {
    const request = formatDate(item?.requestDate);
    const receipt = formatDate(item?.receiptDate || item?.etaDate);
    return `Solicitud: ${request} | Recepcion: ${receipt}`;
  };

  const getRemainingIncidents = () => {
    if (!vehicle) {
      return Number(vehicleForm.incidentsRemaining) || 0;
    }
    const incidents = vehicle.incidents || [];
    const remaining = incidents.filter((incident) => {
      const status = (incident.status || "").toLowerCase();
      return !status.includes("cerrad");
    });
    return remaining.length;
  };

  const handleVehicleFormChange = (field, value) => {
    if (field === "model") {
      setVehicleForm((prev) => ({
        ...prev,
        model: value,
        tower: towerEdited ? prev.tower : getTowerNumber(value)
      }));
      return;
    }
    if (field === "tower") {
      setTowerEdited(true);
    }
    setVehicleForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (group, field, value) => {
    setVehicleForm((prev) => ({
      ...prev,
      [group]: { ...prev[group], [field]: value }
    }));
  };

  const handleItemFormChange = (field, value) => {
    setItemForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveVehicle = async () => {
    try {
      const isVcz = String(vehicle?.model || "").startsWith("VCZ");
      const remainingIncidents = getRemainingIncidents();
      const swEquipmentPayload = isVcz
        ? {
            mcu: vehicleForm.swEquipment.mcu,
            soMcu: vehicleForm.swEquipment.soMcu,
            panels: vehicleForm.swEquipment.panels,
            pcu: vehicleForm.swEquipment.pcu,
            wcu: vehicleForm.swEquipment.wcu,
            bmPcu: vehicleForm.swEquipment.bmPcu,
            eos: vehicleForm.swEquipment.eos
          }
        : {
            mcu: vehicleForm.swEquipment.mcu,
            soMcu: vehicleForm.swEquipment.soMcu,
            pdu: vehicleForm.swEquipment.pdu,
            pcu: vehicleForm.swEquipment.pcu,
            wcu: vehicleForm.swEquipment.wcu,
            ccp: vehicleForm.swEquipment.ccp,
            gcp: vehicleForm.swEquipment.gcp,
            msu: vehicleForm.swEquipment.msu,
            sps: vehicleForm.swEquipment.sps,
            sgs: vehicleForm.swEquipment.sgs,
            bmPcu: vehicleForm.swEquipment.bmPcu,
            bmSgs: vehicleForm.swEquipment.bmSgs,
            bmSps: vehicleForm.swEquipment.bmSps
          };
      const payload = {
        model: vehicleForm.model,
        tower: vehicleForm.tower,
        location: vehicleForm.location,
        status: vehicleForm.status,
        swInstalled: vehicleForm.swInstalled,
        incidentsRemaining: remainingIncidents,
        carWeek: vehicleForm.carWeek,
        swEquipment: swEquipmentPayload,
        serials: vehicleForm.serials
      };
      const { data } = await client.put(`/api/vehicles/${id}`, payload);
      setVehicle(data);
      setEditMode(false);
      setTowerEdited(false);
      setStatusMessage("Ficha actualizada");
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo guardar");
    }
  };

  const handleCancelVehicleEdit = () => {
    setEditMode(false);
    setStatusMessage("");
    setError("");
    setTowerEdited(false);
    if (vehicle) {
      setVehicleForm(buildVehicleForm(vehicle));
    }
  };

  const handleCancelItemEdit = () => {
    setItemMode("");
    setSelectedItemId("");
    setUploadFile(null);
    setStatusMessage("");
    setError("");
    if (EMPTY_ITEM[activeTab]) {
      setItemForm({ ...EMPTY_ITEM[activeTab] });
    }
    setPhotoUploads([]);
    setPhotoInputKey((prev) => prev + 1);
  };

  const openAddMode = () => {
    if (activeTab === "it" || activeTab === "atr") {
      setItemMode("upload");
      setSelectedItemId("");
      setUploadFile(null);
      return;
    }
    if (!EMPTY_ITEM[activeTab]) {
      setStatusMessage("No se puede anadir en esta pestana");
      return;
    }
    setItemMode("add");
    setSelectedItemId("");
    setItemForm({ ...EMPTY_ITEM[activeTab] });
    setPhotoUploads([]);
    setPhotoInputKey((prev) => prev + 1);
  };

  const openEditMode = () => {
    if (activeTab === "info" || activeTab === "sw" || activeTab === "serials") {
      setEditMode((prev) => !prev);
      setTowerEdited(false);
      if (vehicle) {
        setVehicleForm({
          ...buildVehicleForm(vehicle),
          tower: buildVehicleForm(vehicle).tower || getTowerNumber(vehicle.model)
        });
      }
      return;
    }
    if (activeTab === "it" || activeTab === "atr") {
      setItemMode("upload");
      setSelectedItemId("");
      setUploadFile(null);
      return;
    }
    if (!selectedItemId) {
      setStatusMessage("Selecciona un item de la lista");
      return;
    }
    const selected = itemsForTab().find((item) => item._id === selectedItemId);
    if (!selected) {
      setStatusMessage("Selecciona un item de la lista");
      return;
    }
    setItemMode("edit");
    const prepared = { ...selected };
    if (prepared.dueDate) prepared.dueDate = formatDateInput(prepared.dueDate);
    if (prepared.etaDate) prepared.etaDate = formatDateInput(prepared.etaDate);
    if (prepared.date) prepared.date = formatDateInput(prepared.date);
    if (prepared.requestDate) prepared.requestDate = formatDateInput(prepared.requestDate);
    if (prepared.receiptDate) prepared.receiptDate = formatDateInput(prepared.receiptDate);
    if (activeTab === "material") {
      if (!prepared.partNumber && prepared.code) prepared.partNumber = prepared.code;
      if (!prepared.description && prepared.notes) prepared.description = prepared.notes;
      if (!prepared.receiptDate && prepared.etaDate) prepared.receiptDate = prepared.etaDate;
    }
    setItemForm(prepared);
    setPhotoUploads([]);
    setPhotoInputKey((prev) => prev + 1);
  };

  const handleSaveItem = async () => {
    try {
      if (itemMode === "upload") {
        if (!uploadFile) {
          setStatusMessage("Selecciona un archivo");
          return;
        }
        const formData = new FormData();
        formData.append("file", uploadFile);
        formData.append("type", activeTab);
        await client.post(`/api/vehicles/${id}/files`, formData, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        setItemMode("");
        setUploadFile(null);
        fetchVehicle();
        return;
      }
      const payload = { ...itemForm };
      delete payload._id;
      delete payload.createdAt;
      delete payload.updatedAt;
      if (payload.dueDate === "") delete payload.dueDate;
      if (payload.etaDate === "") delete payload.etaDate;
      if (payload.date === "") delete payload.date;
      if (payload.requestDate === "") delete payload.requestDate;
      if (payload.receiptDate === "") delete payload.receiptDate;
      if (payload.quantity === "") delete payload.quantity;
      if (payload.quantity !== undefined && payload.quantity !== null && payload.quantity !== "") {
        const parsedQty = Number(payload.quantity);
        payload.quantity = Number.isNaN(parsedQty) ? 0 : parsedQty;
      }
      let savedItemId = selectedItemId;
      if (itemMode === "add") {
        const response = await client.post(`/api/vehicles/${id}/items`, { type: activeTab, item: payload });
        savedItemId = response.data?._id;
      } else if (itemMode === "edit") {
        await client.put(`/api/vehicles/${id}/items/${selectedItemId}`, {
          type: activeTab,
          item: payload
        });
      }
      if (savedItemId && ["task", "incident"].includes(activeTab)) {
        try {
          await uploadItemPhotos(savedItemId);
        } catch (err) {
          setStatusMessage(
            err.response?.data?.message || "No se pudieron subir las fotos"
          );
        }
      }
      setItemMode("");
      setSelectedItemId("");
      setPhotoUploads([]);
      setPhotoInputKey((prev) => prev + 1);
      fetchVehicle();
      setStatusMessage("Item guardado");
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo guardar");
      setStatusMessage("Error al guardar el item");
    }
  };

  const uploadItemPhotos = async (itemId) => {
    if (!photoUploads.length) return;
    const formData = new FormData();
    formData.append("type", activeTab);
    formData.append("comments", JSON.stringify(photoUploads.map((entry) => entry.comment || "")));
    photoUploads.forEach((entry) => {
      formData.append("photos", entry.file);
    });
    await client.post(`/api/vehicles/${id}/items/${itemId}/photos`, formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
  };

  const handlePhotoSelection = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    setPhotoUploads(files.map((file) => ({ file, comment: "" })));
  };

  const handlePhotoDrop = (files) => {
    const items = Array.from(files || []).filter((file) => file.type?.startsWith("image/"));
    if (items.length === 0) return;
    setPhotoUploads(items.map((file) => ({ file, comment: "" })));
  };

  const handleDocumentDrop = (files) => {
    const items = Array.from(files || []);
    if (items.length === 0) return;
    setUploadFile(items[0]);
  };

  const handlePhotoCommentChange = (index, value) => {
    setPhotoUploads((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, comment: value } : entry))
    );
  };

  const handlePhotoInputClick = () => {
    if (photoInputRef.current) {
      photoInputRef.current.click();
    }
  };

  const buildPhotoUrl = (url) => {
    if (!url) return url;
    const baseUrl = client.defaults.baseURL || "";
    const absolute = url.startsWith("http") ? url : `${baseUrl}${url}`;
    const token = localStorage.getItem("token");
    if (!token) return absolute;
    const separator = absolute.includes("?") ? "&" : "?";
    return `${absolute}${separator}token=${encodeURIComponent(token)}`;
  };

  const buildPhotoFetchUrl = (url) => {
    if (!url) return url;
    const baseUrl = client.defaults.baseURL || "";
    return url.startsWith("http") ? url : `${baseUrl}${url}`;
  };

  useEffect(() => {
    const selected = itemsForTab().find((item) => item._id === selectedItemId);
    if (!selected || !["task", "incident"].includes(activeTab)) {
      setPhotoBlobUrls({});
      return undefined;
    }
    const controller = new AbortController();
    const token = localStorage.getItem("token");
    const load = async () => {
      const entries = {};
      await Promise.all(
        (selected.photos || []).map(async (photo) => {
          try {
            const response = await fetch(buildPhotoFetchUrl(photo.url), {
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
              signal: controller.signal
            });
            if (!response.ok) return;
            const blob = await response.blob();
            entries[photo._id] = URL.createObjectURL(blob);
          } catch (err) {
            // ignore fetch errors
          }
        })
      );
      if (!controller.signal.aborted) {
        setPhotoBlobUrls(entries);
      }
    };
    load();
    return () => {
      controller.abort();
      Object.values(photoBlobUrls).forEach((url) => URL.revokeObjectURL(url));
      setPhotoBlobUrls({});
    };
  }, [activeTab, selectedItemId, vehicle?._id]);

  const handleDeletePhoto = async (itemId, photoId) => {
    try {
      await client.delete(`/api/vehicles/${id}/items/${itemId}/photos/${photoId}`, {
        params: { type: activeTab }
      });
      fetchVehicle();
    } catch (err) {
      setStatusMessage("No se pudo borrar la foto");
    }
  };

  const handleDownloadDocument = async (doc) => {
    try {
      const response = await client.get(doc.url, { responseType: "blob" });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.setAttribute("download", doc.originalName || "documento");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setStatusMessage("No se pudo descargar el documento");
    }
  };

  const handleDeleteDocument = async (docId) => {
    const ok = window.confirm("¿Seguro que quieres borrar este documento?");
    if (!ok) return;
    try {
      await client.delete(`/api/vehicles/${id}/files/${docId}`);
      fetchVehicle();
    } catch (err) {
      setStatusMessage(err.response?.data?.message || "No se pudo borrar el documento");
    }
  };

  const handleExport = () => {
    const rows = [];
    const sectionHeaderRows = [];
    const columnHeaderRows = [];
    if (activeTab === "info" && vehicle) {
      const remainingIncidents = getRemainingIncidents();
      rows.push(["Informacion general"]);
      sectionHeaderRows.push(rows.length);
      rows.push(["Campo", "Valor"]);
      columnHeaderRows.push(rows.length);
      rows.push(["Modelo", vehicle.model]);
      rows.push(["Ubicacion", vehicle.location]);
      rows.push(["Estado", vehicle.status]);
      rows.push(["SW instalado", getSwDisplay(vehicle)]);
      rows.push(["Incidencias restantes", String(remainingIncidents)]);
      rows.push(["CAR", vehicle.carWeek]);
      rows.push(["Actualizado por", vehicle.updatedBy]);
    } else if (activeTab === "sw" && vehicle) {
      rows.push(["SW equipo"]);
      sectionHeaderRows.push(rows.length);
      rows.push(["Componente", "Version"]);
      columnHeaderRows.push(rows.length);
      if (vehicle.model?.startsWith("VCI")) {
        rows.push(["SW MCU", vehicle.swEquipment?.mcu || "-"]);
        rows.push(["SW PDU", vehicle.swEquipment?.pdu || "-"]);
        rows.push(["SW PCU", vehicle.swEquipment?.pcu || "-"]);
        rows.push(["SW WCU", vehicle.swEquipment?.wcu || "-"]);
        rows.push(["SW PANELES", vehicle.swEquipment?.panels || "-"]);
        rows.push(["SW MSU", vehicle.swEquipment?.msu || "-"]);
        rows.push(["SW SPS", vehicle.swEquipment?.sps || "-"]);
        rows.push(["SW SGS", vehicle.swEquipment?.sgs || "-"]);
        rows.push(["BM PCU", vehicle.swEquipment?.bmPcu || "-"]);
        rows.push(["BM SGS", vehicle.swEquipment?.bmSgs || "-"]);
        rows.push(["BM SPS", vehicle.swEquipment?.bmSps || "-"]);
      } else {
        rows.push(["SW MCU", vehicle.swEquipment?.mcu || "-"]);
        rows.push(["SW PANELES", vehicle.swEquipment?.panels || "-"]);
        rows.push(["SW PCU", vehicle.swEquipment?.pcu || "-"]);
        rows.push(["SW WCU", vehicle.swEquipment?.wcu || "-"]);
        rows.push(["BM PCU", vehicle.swEquipment?.bmPcu || "-"]);
        rows.push(["SW EOS", vehicle.swEquipment?.eos || "-"]);
      }
    } else if (activeTab === "serials" && vehicle) {
      rows.push(["Seriado"]);
      sectionHeaderRows.push(rows.length);
      rows.push(["Componente", "Serial"]);
      columnHeaderRows.push(rows.length);
      rows.push(["SN WS", vehicle.serials?.ws || "-"]);
      rows.push(["SN Torre", vehicle.serials?.tower || "-"]);
      rows.push(["SN MCU", vehicle.serials?.mcu || "-"]);
      rows.push(["SN PCU", vehicle.serials?.pcu || "-"]);
      rows.push(["SN EOS", vehicle.serials?.eos || "-"]);
    } else {
      const items = itemsForTab();
      if (items.length === 0) {
        setStatusMessage("No hay datos para exportar");
        return;
      }
      rows.push([currentTab?.label || "Datos"]);
      sectionHeaderRows.push(rows.length);
      rows.push(Object.keys(items[0]).filter((key) => key !== "_id" && key !== "__v"));
      columnHeaderRows.push(rows.length);
      items.forEach((item) => {
        const values = rows[0].map((key) => {
          if (item[key] instanceof Date) return formatDate(item[key]);
          return item[key] ?? "";
        });
        rows.push(values);
      });
    }

    if (rows.length === 0) {
      setStatusMessage("No hay datos para exportar");
      return;
    }

    const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
    const worksheet = XLSX.utils.aoa_to_sheet(rows);

    worksheet["!merges"] = sectionHeaderRows.map((rowIndex) => ({
      s: { r: rowIndex - 1, c: 0 },
      e: { r: rowIndex - 1, c: Math.max(0, maxCols - 1) }
    }));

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

    for (let rowIndex = 1; rowIndex <= rows.length; rowIndex += 1) {
      for (let colIndex = 0; colIndex < maxCols; colIndex += 1) {
        const cellRef = XLSX.utils.encode_cell({ r: rowIndex - 1, c: colIndex });
        const cell = worksheet[cellRef];
        if (!cell) continue;
        if (sectionHeaderRows.includes(rowIndex)) {
          cell.s = sectionHeaderStyle;
        } else if (columnHeaderRows.includes(rowIndex)) {
          cell.s = columnHeaderStyle;
        } else {
          cell.s = dataStyle;
        }
      }
    }

    const colWidths = Array.from({ length: maxCols }, (_, idx) => {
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

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Datos");
    XLSX.writeFile(workbook, `${vehicle?.model || "vehicle"}-${activeTab}.xlsx`);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleDeleteVehicle = async () => {
    const confirmed = window.confirm("¿Seguro que quieres borrar esta ficha?");
    if (!confirmed) return;
    try {
      await client.delete(`/api/vehicles/${id}`);
      navigate("/vehicles");
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo borrar la ficha");
    }
  };

  const renderInfo = () => (
    <div className="panel light">
      {editMode ? (
        <form>
          <label>
            Vehiculo
            <input
              value={vehicleForm.model}
              onChange={(event) => handleVehicleFormChange("model", event.target.value)}
            />
          </label>
          <label>
            Torre
            <input
              value={vehicleForm.tower}
              onChange={(event) => handleVehicleFormChange("tower", event.target.value)}
            />
          </label>
          <label>
            Ubicacion
            <select
              value={vehicleForm.location}
              onChange={(event) => handleVehicleFormChange("location", event.target.value)}
            >
              <option value="Madrid">Madrid</option>
              <option value="Sevilla">Sevilla</option>
              <option value="Trubia">Trubia</option>
              <option value="Almeria">Almeria</option>
              <option value="Calatayud">Calatayud</option>
            </select>
          </label>
          <label>
            Estado
            <select
              value={vehicleForm.status}
              onChange={(event) => handleVehicleFormChange("status", event.target.value)}
            >
              <option value="Completo">Completo</option>
              <option value="Abierto">Abierto</option>
              <option value="Semi-Operacional">Semi-Operacional</option>
              <option value="Bloqueada">Bloqueada</option>
            </select>
          </label>
          <label>
            SW instalado
            <input
              value={vehicleForm.swInstalled}
              onChange={(event) => handleVehicleFormChange("swInstalled", event.target.value)}
            />
          </label>
          <label>
            Fecha prevista CAR
            <input
              value={vehicleForm.carWeek}
              onChange={(event) => handleVehicleFormChange("carWeek", event.target.value)}
            />
          </label>
          <button className="button primary" type="button" onClick={handleSaveVehicle}>
            Guardar
          </button>
          <button className="button ghost" type="button" onClick={handleCancelVehicleEdit}>
            Cerrar
          </button>
        </form>
      ) : (
        <div className="info-grid">
          <div className="info-row">
            <span>Torre:</span>
            <span>{vehicle?.tower || getTowerNumber(vehicle?.model)}</span>
          </div>
          <div className="info-row">
            <span>Estado:</span>
            <span>{vehicle?.status || "-"}</span>
          </div>
          <div className="info-row">
            <span>Ubicacion:</span>
            <span>{vehicle?.location || "-"}</span>
          </div>
          <div className="info-row">
            <span>SW instalado:</span>
            <span>{getSwDisplay(vehicle)}</span>
          </div>
          <div className="info-row">
            <span>Incidencias restantes:</span>
            <span>{vehicle ? getRemainingIncidents() : "-"}</span>
          </div>
          <div className="info-row">
            <span>Fecha prevista CAR:</span>
            <span>{vehicle?.carWeek || "-"}</span>
          </div>
          <div className="info-row">
            <span>Actualizado por:</span>
            <span>{vehicle?.updatedBy || "-"}</span>
          </div>
          <div className="info-row">
            <span>Fecha de modificacion:</span>
            <span>{vehicle ? formatDateTime(vehicle.updatedAt) : "-"}</span>
          </div>
        </div>
      )}
    </div>
  );

  const getTabMeta = () => {
    if (!vehicle) {
      return { updatedBy: "-", updatedAt: null };
    }
    if (activeTab === "info" || activeTab === "sw" || activeTab === "serials") {
      return { updatedBy: vehicle.updatedBy || "-", updatedAt: vehicle.updatedAt };
    }
    const items = itemsForTab();
    if (items.length === 0) {
      return { updatedBy: "-", updatedAt: null };
    }
    const selected = selectedItemId ? items.find((item) => item._id === selectedItemId) : null;
    const latest =
      selected ||
      items.reduce((acc, item) => {
        const itemDate = new Date(item.updatedAt || item.createdAt || 0);
        if (!acc) return { item, date: itemDate };
        return itemDate > acc.date ? { item, date: itemDate } : acc;
      }, null);
    const target = latest?.item || items[0];
    if (activeTab === "it" || activeTab === "atr") {
      return {
        updatedBy: target.uploadedBy || "-",
        updatedAt: target.updatedAt || target.createdAt || null
      };
    }
    return {
      updatedBy: target.updatedBy || "-",
      updatedAt: target.updatedAt || target.createdAt || null
    };
  };

  const renderSw = () => (
    <div className="panel light">
      {vehicle?.model?.startsWith("VCI") ? (
        editMode ? (
          <form>
            <label>
              SW MCU
              <input
                value={vehicleForm.swEquipment.mcu}
                onChange={(event) => handleNestedChange("swEquipment", "mcu", event.target.value)}
              />
            </label>
            <label>
              SO MCU
              <input
                value={vehicleForm.swEquipment.soMcu}
                onChange={(event) => handleNestedChange("swEquipment", "soMcu", event.target.value)}
              />
            </label>
            <label>
              SW PDU
              <input
                value={vehicleForm.swEquipment.pdu}
                onChange={(event) => handleNestedChange("swEquipment", "pdu", event.target.value)}
              />
            </label>
            <label>
              SW PCU
              <input
                value={vehicleForm.swEquipment.pcu}
                onChange={(event) => handleNestedChange("swEquipment", "pcu", event.target.value)}
              />
            </label>
            <label>
              SW WCU
              <input
                value={vehicleForm.swEquipment.wcu}
                onChange={(event) => handleNestedChange("swEquipment", "wcu", event.target.value)}
              />
            </label>
            <label>
              SW CCP
              <input
                value={vehicleForm.swEquipment.ccp}
                onChange={(event) => handleNestedChange("swEquipment", "ccp", event.target.value)}
              />
            </label>
            <label>
              SW GCP
              <input
                value={vehicleForm.swEquipment.gcp}
                onChange={(event) => handleNestedChange("swEquipment", "gcp", event.target.value)}
              />
            </label>
            <label>
              SW MSU
              <input
                value={vehicleForm.swEquipment.msu}
                onChange={(event) => handleNestedChange("swEquipment", "msu", event.target.value)}
              />
            </label>
            <label>
              SW SPS
              <input
                value={vehicleForm.swEquipment.sps}
                onChange={(event) => handleNestedChange("swEquipment", "sps", event.target.value)}
              />
            </label>
            <label>
              SW SGS
              <input
                value={vehicleForm.swEquipment.sgs}
                onChange={(event) => handleNestedChange("swEquipment", "sgs", event.target.value)}
              />
            </label>
            <label>
              BM PCU
              <input
                value={vehicleForm.swEquipment.bmPcu}
                onChange={(event) => handleNestedChange("swEquipment", "bmPcu", event.target.value)}
              />
            </label>
            <label>
              BM SGS
              <input
                value={vehicleForm.swEquipment.bmSgs}
                onChange={(event) => handleNestedChange("swEquipment", "bmSgs", event.target.value)}
              />
            </label>
            <label>
              BM SPS
              <input
                value={vehicleForm.swEquipment.bmSps}
                onChange={(event) => handleNestedChange("swEquipment", "bmSps", event.target.value)}
              />
            </label>
            <button className="button primary" type="button" onClick={handleSaveVehicle}>
              Guardar
            </button>
            <button className="button ghost" type="button" onClick={handleCancelVehicleEdit}>
              Cerrar
            </button>
          </form>
        ) : (
          <div className="info-grid">
            <div className="info-row">
              <span>SW MCU:</span>
              <span>{vehicle?.swEquipment?.mcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SO MCU:</span>
              <span>{vehicle?.swEquipment?.soMcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW PDU:</span>
              <span>{vehicle?.swEquipment?.pdu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW PCU:</span>
              <span>{vehicle?.swEquipment?.pcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW WCU:</span>
              <span>{vehicle?.swEquipment?.wcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW CCP:</span>
              <span>{vehicle?.swEquipment?.ccp || vehicle?.swEquipment?.panels || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW GCP:</span>
              <span>{vehicle?.swEquipment?.gcp || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW MSU:</span>
              <span>{vehicle?.swEquipment?.msu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW SPS:</span>
              <span>{vehicle?.swEquipment?.sps || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW SGS:</span>
              <span>{vehicle?.swEquipment?.sgs || "-"}</span>
            </div>
            <div className="info-row">
              <span>BM PCU:</span>
              <span>{vehicle?.swEquipment?.bmPcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>BM SGS:</span>
              <span>{vehicle?.swEquipment?.bmSgs || "-"}</span>
            </div>
            <div className="info-row">
              <span>BM SPS:</span>
              <span>{vehicle?.swEquipment?.bmSps || "-"}</span>
            </div>
          </div>
        )
      ) : vehicle?.model?.startsWith("VCZ") ? (
        editMode ? (
          <form>
            <label>
              SW MCU
              <input
                value={vehicleForm.swEquipment.mcu}
                onChange={(event) => handleNestedChange("swEquipment", "mcu", event.target.value)}
              />
            </label>
            <label>
              SO MCU
              <input
                value={vehicleForm.swEquipment.soMcu}
                onChange={(event) => handleNestedChange("swEquipment", "soMcu", event.target.value)}
              />
            </label>
            <label>
              SW PANELES
              <input
                value={vehicleForm.swEquipment.panels}
                onChange={(event) => handleNestedChange("swEquipment", "panels", event.target.value)}
              />
            </label>
            <label>
              SW PCU
              <input
                value={vehicleForm.swEquipment.pcu}
                onChange={(event) => handleNestedChange("swEquipment", "pcu", event.target.value)}
              />
            </label>
            <label>
              SW WCU
              <input
                value={vehicleForm.swEquipment.wcu}
                onChange={(event) => handleNestedChange("swEquipment", "wcu", event.target.value)}
              />
            </label>
            <label>
              BM PCU
              <input
                value={vehicleForm.swEquipment.bmPcu}
                onChange={(event) => handleNestedChange("swEquipment", "bmPcu", event.target.value)}
              />
            </label>
            <label>
              SW EOS
              <input
                value={vehicleForm.swEquipment.eos}
                onChange={(event) => handleNestedChange("swEquipment", "eos", event.target.value)}
              />
            </label>
            <button className="button primary" type="button" onClick={handleSaveVehicle}>
              Guardar
            </button>
            <button className="button ghost" type="button" onClick={handleCancelVehicleEdit}>
              Cerrar
            </button>
          </form>
        ) : (
          <div className="info-grid">
            <div className="info-row">
              <span>SW MCU:</span>
              <span>{vehicle?.swEquipment?.mcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SO MCU:</span>
              <span>{vehicle?.swEquipment?.soMcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW PANELES:</span>
              <span>{vehicle?.swEquipment?.panels || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW PCU:</span>
              <span>{vehicle?.swEquipment?.pcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW WCU:</span>
              <span>{vehicle?.swEquipment?.wcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>BM PCU:</span>
              <span>{vehicle?.swEquipment?.bmPcu || "-"}</span>
            </div>
            <div className="info-row">
              <span>SW EOS:</span>
              <span>{vehicle?.swEquipment?.eos || "-"}</span>
            </div>
          </div>
        )
      ) : null}
    </div>
  );

  const renderSerials = () => (
    <div className="panel light">
      {editMode ? (
        <form>
          <label>
            SN WS
            <input
              value={vehicleForm.serials.ws}
              onChange={(event) => handleNestedChange("serials", "ws", event.target.value)}
            />
          </label>
          <label>
            SN Torre
            <input
              value={vehicleForm.serials.tower}
              onChange={(event) => handleNestedChange("serials", "tower", event.target.value)}
            />
          </label>
          <label>
            SN MCU
            <input
              value={vehicleForm.serials.mcu}
              onChange={(event) => handleNestedChange("serials", "mcu", event.target.value)}
            />
          </label>
          <label>
            SN PCU
            <input
              value={vehicleForm.serials.pcu}
              onChange={(event) => handleNestedChange("serials", "pcu", event.target.value)}
            />
          </label>
          <label>
            SN EOS
            <input
              value={vehicleForm.serials.eos}
              onChange={(event) => handleNestedChange("serials", "eos", event.target.value)}
            />
          </label>
          <button className="button primary" type="button" onClick={handleSaveVehicle}>
            Guardar
          </button>
          <button className="button ghost" type="button" onClick={handleCancelVehicleEdit}>
            Cerrar
          </button>
        </form>
      ) : (
        <div className="info-grid">
          <div className="info-row">
            <span>SN WS:</span>
            <span>{vehicle?.serials?.ws || "-"}</span>
          </div>
          <div className="info-row">
            <span>SN Torre:</span>
            <span>{vehicle?.serials?.tower || "-"}</span>
          </div>
          <div className="info-row">
            <span>SN MCU:</span>
            <span>{vehicle?.serials?.mcu || "-"}</span>
          </div>
          <div className="info-row">
            <span>SN PCU:</span>
            <span>{vehicle?.serials?.pcu || "-"}</span>
          </div>
          <div className="info-row">
            <span>SN EOS:</span>
            <span>{vehicle?.serials?.eos || "-"}</span>
          </div>
        </div>
      )}
    </div>
  );

  const renderItemForm = (inline = false) => {
    if (!itemMode) return null;
    if (itemMode === "upload") {
      return (
        <div className="panel light">
          <h3>Subir documento</h3>
          <form>
            <label>
              Archivo
              <div
                className={`drop-zone ${docDragActive ? "active" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDocDragActive(true);
                }}
                onDragLeave={() => setDocDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDocDragActive(false);
                  handleDocumentDrop(event.dataTransfer.files);
                }}
              >
                <input
                  type="file"
                  onChange={(event) => setUploadFile(event.target.files?.[0] || null)}
                />
                <span>{uploadFile ? uploadFile.name : "Arrastra el documento aqui o haz clic para buscar"}</span>
              </div>
            </label>
            <button className="button primary" type="button" onClick={handleSaveItem}>
              Guardar
            </button>
            <button className="button ghost" type="button" onClick={handleCancelItemEdit}>
              Cerrar
            </button>
          </form>
        </div>
      );
    }
    return (
      <div className={inline ? "panel light inline-form" : "panel light"}>
        {itemMode === "add" && <h3>Nuevo item</h3>}
        <form>
          {activeTab === "task" && (
            <>
              <label>
                Tarea
                <input
                  value={itemForm.title}
                  onChange={(event) => handleItemFormChange("title", event.target.value)}
                />
              </label>
              <label>
                Estado
                <select
                  value={itemForm.status}
                  onChange={(event) => handleItemFormChange("status", event.target.value)}
                >
                  <option value="Cerrada">Cerrada</option>
                  <option value="Abierta">Abierta</option>
                  <option value="Bloqueada">Bloqueada</option>
                </select>
              </label>
              <label>
                Fecha prevista
                <input
                  type="date"
                  value={itemForm.dueDate || ""}
                  onChange={(event) => handleItemFormChange("dueDate", event.target.value)}
                />
              </label>
              <label>
                Comentarios
                <textarea
                  value={itemForm.notes || ""}
                  onChange={(event) => handleItemFormChange("notes", event.target.value)}
                />
              </label>
              <label>
                Anadir fotos
                <input
                  key={`photos-task-${photoInputKey}`}
                  ref={photoInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoSelection}
                  style={{ display: "none" }}
                />
                <div
                  className={`drop-zone ${photoDragActive ? "active" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setPhotoDragActive(true);
                  }}
                  onDragLeave={() => setPhotoDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setPhotoDragActive(false);
                    handlePhotoDrop(event.dataTransfer.files);
                  }}
                >
                  <button className="button" type="button" onClick={handlePhotoInputClick}>
                    Anadir
                  </button>
                  <span>o arrastra aqui</span>
                </div>
              </label>
              {photoUploads.length > 0 && (
                <div className="photo-list">
                  {photoUploads.map((entry, index) => (
                    <label key={`${entry.file.name}-${index}`} className="photo-item">
                      {entry.file.name}
                      <input
                        placeholder="Comentario de la foto"
                        value={entry.comment}
                        onChange={(event) => handlePhotoCommentChange(index, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
          {activeTab === "incident" && (
            <>
              <label>
                Codigo
                <input
                  value={itemForm.code || ""}
                  onChange={(event) => handleItemFormChange("code", event.target.value)}
                />
              </label>
              <label>
                Incidencia
                <input
                  value={itemForm.title}
                  onChange={(event) => handleItemFormChange("title", event.target.value)}
                />
              </label>
              <label>
                Estado
                <select
                  value={itemForm.status}
                  onChange={(event) => handleItemFormChange("status", event.target.value)}
                >
                  <option value="Cerrada">Cerrada</option>
                  <option value="Abierta">Abierta</option>
                  <option value="Bloqueada">Bloqueada</option>
                </select>
              </label>
              <label>
                Fecha prevista
                <input
                  type="date"
                  value={itemForm.dueDate || ""}
                  onChange={(event) => handleItemFormChange("dueDate", event.target.value)}
                />
              </label>
              <label>
                Comentario
                <textarea
                  value={itemForm.notes || ""}
                  onChange={(event) => handleItemFormChange("notes", event.target.value)}
                />
              </label>
              <label>
                Anadir fotos
                <input
                  key={`photos-incident-${photoInputKey}`}
                  ref={photoInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoSelection}
                  style={{ display: "none" }}
                />
                <div
                  className={`drop-zone ${photoDragActive ? "active" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setPhotoDragActive(true);
                  }}
                  onDragLeave={() => setPhotoDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setPhotoDragActive(false);
                    handlePhotoDrop(event.dataTransfer.files);
                  }}
                >
                  <button className="button" type="button" onClick={handlePhotoInputClick}>
                    Anadir
                  </button>
                  <span>o arrastra aqui</span>
                </div>
              </label>
              {photoUploads.length > 0 && (
                <div className="photo-list">
                  {photoUploads.map((entry, index) => (
                    <label key={`${entry.file.name}-${index}`} className="photo-item">
                      {entry.file.name}
                      <input
                        placeholder="Comentario de la foto"
                        value={entry.comment}
                        onChange={(event) => handlePhotoCommentChange(index, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
          {activeTab === "material" && (
            <>
              <label>
                Semana
                <input
                  value={itemForm.week || ""}
                  onChange={(event) => handleItemFormChange("week", event.target.value)}
                />
              </label>
              <label>
                PN
                <input
                  value={itemForm.partNumber || ""}
                  onChange={(event) => handleItemFormChange("partNumber", event.target.value)}
                />
              </label>
              <label>
                Material
                <input
                  value={itemForm.material || ""}
                  onChange={(event) => handleItemFormChange("material", event.target.value)}
                />
              </label>
              <label>
                Cantidad
                <input
                  type="number"
                  min="0"
                  value={itemForm.quantity ?? ""}
                  onChange={(event) => handleItemFormChange("quantity", event.target.value)}
                />
              </label>
              <label>
                Fecha solicitud
                <input
                  type="date"
                  value={itemForm.requestDate || ""}
                  onChange={(event) => handleItemFormChange("requestDate", event.target.value)}
                />
              </label>
              <label>
                Fecha recepcion
                <input
                  type="date"
                  value={itemForm.receiptDate || ""}
                  onChange={(event) => handleItemFormChange("receiptDate", event.target.value)}
                />
              </label>
              <label>
                Estado
                <select
                  value={itemForm.status || "Pedido"}
                  onChange={(event) => handleItemFormChange("status", event.target.value)}
                >
                  <option value="Pedido">Pedido</option>
                  <option value="Recibido">Recibido</option>
                  <option value="Falta stock">Falta stock</option>
                </select>
              </label>
              <label>
                Comentario
                <textarea
                  value={itemForm.description || ""}
                  onChange={(event) => handleItemFormChange("description", event.target.value)}
                />
              </label>
            </>
          )}
          {activeTab === "actionPlan" && (
            <>
              <label>
                Accion
                <input
                  value={itemForm.title}
                  onChange={(event) => handleItemFormChange("title", event.target.value)}
                />
              </label>
              <label>
                Estado
                <select
                  value={itemForm.status || "Abierta"}
                  onChange={(event) => handleItemFormChange("status", event.target.value)}
                >
                  <option value="Abierta">Abierta</option>
                  <option value="Cerrada">Cerrada</option>
                  <option value="Bloqueada">Bloqueada</option>
                </select>
              </label>
              <label>
                Fecha
                <input
                  type="date"
                  value={itemForm.date || ""}
                  onChange={(event) => handleItemFormChange("date", event.target.value)}
                />
              </label>
              <label>
                Comentario
                <textarea
                  value={itemForm.notes || ""}
                  onChange={(event) => handleItemFormChange("notes", event.target.value)}
                />
              </label>
            </>
          )}
          {activeTab === "cannibalization" && (
            <>
              <label>
                Codigo
                <input
                  value={itemForm.code || ""}
                  onChange={(event) => handleItemFormChange("code", event.target.value)}
                />
              </label>
              <label>
                Canibalizacion
                <input
                  value={itemForm.title}
                  onChange={(event) => handleItemFormChange("title", event.target.value)}
                />
              </label>
              <label>
                Estado
                <input
                  value={itemForm.status}
                  onChange={(event) => handleItemFormChange("status", event.target.value)}
                />
              </label>
              <label>
                Fecha prevista llegada
                <input
                  type="date"
                  value={itemForm.etaDate || ""}
                  onChange={(event) => handleItemFormChange("etaDate", event.target.value)}
                />
              </label>
              <label>
                SN POST
                <input
                  value={itemForm.fromSerial || ""}
                  onChange={(event) => handleItemFormChange("fromSerial", event.target.value)}
                />
              </label>
              <label>
                SN PRE
                <input
                  value={itemForm.toSerial || ""}
                  onChange={(event) => handleItemFormChange("toSerial", event.target.value)}
                />
              </label>
              <label>
                Comentario
                <textarea
                  value={itemForm.notes || ""}
                  onChange={(event) => handleItemFormChange("notes", event.target.value)}
                />
              </label>
            </>
          )}
          <button className="button primary" type="button" onClick={handleSaveItem}>
            Guardar
          </button>
          <button className="button ghost" type="button" onClick={handleCancelItemEdit}>
            Cerrar
          </button>
        </form>
        {statusMessage && <p className="error">{statusMessage}</p>}
        {error && <p className="error">{error}</p>}
      </div>
    );
  };

  const renderList = () => {
    const items = itemsForTab();
    if (activeTab === "it" || activeTab === "atr") {
      if (items.length === 0) {
        return <p>No hay documentos cargados.</p>;
      }
      return (
        <div className="doc-table">
          <div className="doc-table-header">
            <span>Documento</span>
            <span>Tamano</span>
            <span>Subido por</span>
            <span>Actualizado</span>
            <span>Accion</span>
          </div>
          {items.map((doc) => (
            <div
              key={doc._id}
              className="doc-table-row"
              onClick={() => handleDownloadDocument(doc)}
            >
              <span>{doc.originalName || "Documento"}</span>
              <span>{doc.size ? formatFileSize(doc.size) : "-"}</span>
              <span>{doc.uploadedBy || "-"}</span>
              <span>{formatDateTime(doc.updatedAt || doc.createdAt)}</span>
              <button
                className="button ghost"
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleDeleteDocument(doc._id);
                }}
              >
                Borrar
              </button>
            </div>
          ))}
        </div>
      );
    }
    if (activeTab === "material") {
      if (items.length === 0) {
        return <p>No hay items cargados.</p>;
      }
      return (
        <div className="material-table">
          <div className="material-table-header">
            <span>Semana</span>
            <span>PN</span>
            <span>Material</span>
            <span>Cantidad</span>
            <span>Solicitud</span>
            <span>Recepcion</span>
            <span>Estado</span>
            <span>Comentario</span>
            <span>Actualizado</span>
          </div>
          {items.map((item) => {
            const isOpen = item._id === selectedItemId;
            return (
              <div key={item._id} className="item-block">
                <button
                  type="button"
                  className={`material-table-row ${getRowClass(item.status, activeTab)} ${isOpen ? "selected" : ""}`}
                  onClick={() => setSelectedItemId(isOpen ? "" : item._id)}
                >
                  <span>{item.week || "-"}</span>
                  <span>{item.partNumber || item.code || "-"}</span>
                  <span>{item.material || "-"}</span>
                  <span>{item.quantity ?? "-"}</span>
                  <span>{formatDate(item.requestDate)}</span>
                  <span>{formatDate(item.receiptDate || item.etaDate)}</span>
                  <span className="item-status">{item.status || "-"}</span>
                  <span>{item.description || item.notes || "-"}</span>
                  <span>{formatDateTime(item.updatedAt || item.createdAt)}{item.updatedBy ? ` | ${item.updatedBy}` : ""}</span>
                </button>
                {isOpen && itemMode === "edit" && renderItemForm(true)}
              </div>
            );
          })}
        </div>
      );
    }
    if (items.length === 0) {
      return <p>No hay items cargados.</p>;
    }
    return (
      <div className={`item-table item-table-${activeTab}`}>
        {activeTab === "task" && (
          <div className="item-table-header">
            <span>Tarea</span>
            <span>Estado</span>
            <span>Fecha prevista</span>
            <span>Comentario</span>
            <span>Actualizado</span>
          </div>
        )}
        {activeTab === "incident" && (
          <div className="item-table-header">
            <span>Codigo</span>
            <span>Titulo</span>
            <span>Estado</span>
            <span>Fecha prevista</span>
            <span>Comentario</span>
            <span>Actualizado</span>
          </div>
        )}
        {activeTab === "actionPlan" && (
          <div className="item-table-header">
            <span>Accion</span>
            <span>Estado</span>
            <span>Fecha</span>
            <span>Comentario</span>
            <span>Actualizado</span>
          </div>
        )}
        {activeTab === "cannibalization" && (
          <div className="item-table-header">
            <span>Codigo</span>
            <span>Titulo</span>
            <span>Estado</span>
            <span>ETA</span>
            <span>SN POST</span>
            <span>SN PRE</span>
            <span>Comentario</span>
            <span>Actualizado</span>
          </div>
        )}
        {items.map((item) => {
          const isOpen = item._id === selectedItemId;
          return (
            <div key={item._id} className="item-block">
              <button
                type="button"
                className={`item-table-row ${getRowClass(item.status, activeTab)} ${isOpen ? "selected" : ""}`}
                onClick={() => setSelectedItemId(isOpen ? "" : item._id)}
              >
                {activeTab === "task" && (
                  <>
                    <span>{item.title || "-"}</span>
                    <span className="item-status">{item.status || "-"}</span>
                    <span>{formatDate(item.dueDate)}</span>
                    <span>{item.notes || "-"}</span>
                    <span>
                      {formatDateTime(item.updatedAt || item.createdAt)}
                      {item.updatedBy ? ` | ${item.updatedBy}` : ""}
                    </span>
                  </>
                )}
                {activeTab === "incident" && (
                  <>
                    <span>{item.code || "-"}</span>
                    <span>{item.title || "-"}</span>
                    <span className="item-status">{item.status || "-"}</span>
                    <span>{formatDate(item.dueDate)}</span>
                    <span>{item.notes || "-"}</span>
                    <span>
                      {formatDateTime(item.updatedAt || item.createdAt)}
                      {item.updatedBy ? ` | ${item.updatedBy}` : ""}
                    </span>
                  </>
                )}
                {activeTab === "actionPlan" && (
                  <>
                    <span>{item.title || "-"}</span>
                    <span className="item-status">{item.status || "-"}</span>
                    <span>{formatDate(item.date)}</span>
                    <span>{item.notes || "-"}</span>
                    <span>
                      {formatDateTime(item.updatedAt || item.createdAt)}
                      {item.updatedBy ? ` | ${item.updatedBy}` : ""}
                    </span>
                  </>
                )}
                {activeTab === "cannibalization" && (
                  <>
                    <span>{item.code || "-"}</span>
                    <span>{item.title || "-"}</span>
                    <span className="item-status">{item.status || "-"}</span>
                    <span>{formatDate(item.etaDate)}</span>
                    <span>{item.fromSerial || "-"}</span>
                    <span>{item.toSerial || "-"}</span>
                    <span>{item.notes || "-"}</span>
                    <span>
                      {formatDateTime(item.updatedAt || item.createdAt)}
                      {item.updatedBy ? ` | ${item.updatedBy}` : ""}
                    </span>
                  </>
                )}
              </button>
              {isOpen && ["task", "incident"].includes(activeTab) && item.photos?.length > 0 && (
                <div className="item-photos">
                  {item.photos.map((photo) => (
                    <div key={photo._id} className="item-photo">
                      <button
                        className="photo-thumb"
                        type="button"
                        onClick={() => setPhotoPreview(photo)}
                      >
                        <img
                          src={photoBlobUrls[photo._id] || buildPhotoUrl(photo.url)}
                          alt={photo.originalName || "Foto"}
                        />
                      </button>
                      {photo.comment && <span className="photo-comment">{photo.comment}</span>}
                      <button
                        className="button ghost photo-delete"
                        type="button"
                        onClick={() => {
                          const ok = window.confirm("¿Seguro que quieres borrar esta foto?");
                          if (ok) {
                            handleDeletePhoto(item._id, photo._id);
                          }
                        }}
                      >
                        Borrar
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {isOpen && itemMode === "edit" && renderItemForm(true)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderContent = () => {
    if (activeTab === "info") return renderInfo();
    if (activeTab === "sw") return renderSw();
    if (activeTab === "serials") return renderSerials();
      return (
        <div className="panel light">
          {renderList()}
          {(itemMode === "add" || itemMode === "upload") && renderItemForm()}
        </div>
      );
    };

  const tabMeta = getTabMeta();

  return (
    <div className="app-shell theme-dashboard">
      <div className="page-title">{vehicle?.model || "VCI01"}</div>
      <header className="topbar topbar-actions">
        <Link className="button ghost" to="/">
          Inicio
        </Link>
        <div className="topbar-title">Programa VCR8X8</div>
        <button className="button ghost" onClick={handleLogout}>
          Salir
        </button>
      </header>

      <main className="page-content">
        <div className="tab-bar" id="section-top" ref={sectionTopRef}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              className={`tab ${tab.key === activeTab ? "active" : ""}`}
              onClick={() => {
                setActiveTab(tab.key);
                setEditMode(false);
                setItemMode("");
                setSelectedItemId("");
                setUploadFile(null);
              }}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="detail-grid">
          <div>
            {currentTab && renderContent()}
            {(activeTab !== "info" || editMode) && (
              <div className="tab-meta info-grid">
                <div className="info-row">
                  <span>Actualizado por:</span>
                  <span>{tabMeta.updatedBy}</span>
                </div>
                <div className="info-row">
                  <span>Fecha de modificacion:</span>
                  <span>{tabMeta.updatedAt ? formatDateTime(tabMeta.updatedAt) : "-"}</span>
                </div>
              </div>
            )}
            <div className="divider" />
          <button
            className="button ghost"
            type="button"
            onClick={() => {
              setItemMode("");
              setEditMode(false);
              setSelectedItemId("");
              setStatusMessage("");
              setError("");
              if (sectionTopRef.current) {
                sectionTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
              if (vehicle?.model) {
                const prefix = vehicle.model.startsWith("VCZ") ? "VCZ" : "VCI";
                navigate(`/vehicles?model=${prefix}`);
              }
            }}
          >
            Volver
          </button>
          </div>

          <aside className="detail-actions">
            <button className="button" type="button" onClick={openEditMode}>
              Editar
            </button>
            <button className="button" type="button" onClick={openAddMode}>
              Anadir
            </button>
            <button className="button" type="button" onClick={handleExport}>
              Extraer datos
            </button>
            <button className="button danger" type="button" onClick={handleDeleteVehicle}>
              Borrar ficha
            </button>
          </aside>
        </div>
      </main>

      <div className="footerbar" />
      {photoPreview && (
        <div className="photo-modal" onClick={() => setPhotoPreview(null)}>
          <div className="photo-modal-content" onClick={(event) => event.stopPropagation()}>
            <img
              src={photoBlobUrls[photoPreview._id] || buildPhotoUrl(photoPreview.url)}
              alt={photoPreview.originalName || "Foto"}
            />
            {photoPreview.comment && <p>{photoPreview.comment}</p>}
            <button className="button ghost" type="button" onClick={() => setPhotoPreview(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehicleDetailPage;

