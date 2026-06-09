import { Link, useNavigate } from "react-router-dom";

const LandingPage = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="landing">
      <header className="landing-header">
        <img
          className="landing-logo"
          src="/vehicle-images/logoemegroup.png"
          alt="Logo EME Group"
        />
        <button className="button ghost landing-logout" type="button" onClick={handleLogout}>
          Cerrar sesion
        </button>
        <h1 className="landing-title">Programa VCR8X8</h1>
      </header>

      <section className="landing-vehicles" aria-label="Selecciona un vehiculo">
        <Link className="vehicle-link" to="/vehicles?model=VCI" aria-label="Acceder a VCI">
          <img src="/vehicle-images/vci.png" alt="Vehiculo VCI" />
          <span className="vehicle-caption">VCI(W30)</span>
        </Link>
        <Link className="vehicle-link" to="/vehicles?model=VCZ" aria-label="Acceder a VCZ">
          <img src="/vehicle-images/vcz.png" alt="Vehiculo VCZ" />
          <span className="vehicle-caption">VCZ (G2)</span>
        </Link>
      </section>
    </div>
  );
};

export default LandingPage;
