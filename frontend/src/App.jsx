import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import VehicleSearchPage from "./pages/VehicleSearchPage.jsx";
import VehicleDetailPage from "./pages/VehicleDetailPage.jsx";

const App = () => {
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    const checkMaintenance = async () => {
      try {
        const response = await fetch("/health", { cache: "no-store" });
        const data = await response.json();
        setMaintenance(data?.status === "maintenance");
      } catch (err) {
        setMaintenance(false);
      }
    };

    checkMaintenance();
  }, []);

  return (
    <>
      {maintenance && (
        <div className="maintenance-banner" role="status" aria-live="polite">
          La aplicacion esta en mantenimiento. Algunas funciones pueden no estar disponibles.
        </div>
      )}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/vehicles" element={<VehicleSearchPage />} />
        <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;
