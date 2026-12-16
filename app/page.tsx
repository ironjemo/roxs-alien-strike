"use client";

import { useState } from "react";

type Panel = "home" | "arsenal" | "ranking" | "settings";

export default function Home() {
  const [panel, setPanel] = useState<Panel>("home");
  const [sound, setSound] = useState(true);
  const [missionStarted, setMissionStarted] = useState(false);

  const openPanel = (next: Panel) => {
    setPanel(next);
    setMissionStarted(false);
  };

  return (
    <main className="game-shell">
      <div className="scanlines" />

      <header className="topbar">
        <button className="brand" onClick={() => openPanel("home")}>
          <span className="brand-mark">R</span>
          <span>
            <strong>ROXS</strong>
            <small>ALIEN STRIKE</small>
          </span>
        </button>

        <nav className="main-nav">
          <button
            className={panel === "home" ? "nav-link active" : "nav-link"}
            onClick={() => openPanel("home")}
          >
            INICIO
          </button>
          <button
            className={panel === "arsenal" ? "nav-link active" : "nav-link"}
            onClick={() => openPanel("arsenal")}
          >
            ARSENAL
          </button>
          <button
            className={panel === "ranking" ? "nav-link active" : "nav-link"}
            onClick={() => openPanel("ranking")}
          >
            CLASIFICACIÓN
          </button>
        </nav>

        <div className="system-status">
          <span className="status-dot" />
          SISTEMA ONLINE
        </div>
      </header>

      <section className="hero">
        <div className="hero-grid" />
        <div className="planet planet-one" />
        <div className="planet planet-two" />

        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            OPERACIÓN DE COMBATE // 001
          </div>

          {panel === "home" && (
            <>
              <h1 className="hero-title">
                ROXS
                <span>ALIEN STRIKE</span>
              </h1>

              <p className="hero-description">
                LA HUMANIDAD ESTÁ AL BORDE DE LA EXTINCIÓN.
                <br />
                TU MISIÓN ES RECUPERAR LA COLONIA.
              </p>

              <div className="mission-info">
                <div>
                  <small>SECTOR</small>
                  <strong>ORION-09</strong>
                </div>
                <div>
                  <small>AMENAZA</small>
                  <strong className="danger">CRÍTICA</strong>
                </div>
                <div>
                  <small>ESTADO</small>
                  <strong>EN ESPERA</strong>
                </div>
              </div>

              <button
                className="play-button"
                onClick={() => setMissionStarted(true)}
              >
                <span>▶</span>
                INICIAR MISIÓN
                <span className="button-arrow">↗</span>
              </button>

              <p className="hint">
                PREPÁRATE, SOLDADO. NO HAY SEGUNDA OPORTUNIDAD.
              </p>
            </>
          )}

          {panel === "arsenal" && (
            <div className="info-panel">
              <span className="panel-tag">EQUIPAMIENTO // 01</span>
              <h1 className="section-title">ARSENAL</h1>
              <p>Selecciona tu armamento para la misión.</p>
              <div className="weapon-list">
                <div><b>01</b><span>PLASMA RIFLE</span><strong>DISPONIBLE</strong></div>
                <div><b>02</b><span>SHOTGUN</span><strong className="locked">BLOQUEADO</strong></div>
                <div><b>03</b><span>LASER CANNON</span><strong className="locked">BLOQUEADO</strong></div>
              </div>
              <button className="back-button" onClick={() => openPanel("home")}>← VOLVER AL INICIO</button>
            </div>
          )}

          {panel === "ranking" && (
            <div className="info-panel">
              <span className="panel-tag">CENTRO DE DATOS // 02</span>
              <h1 className="section-title">CLASIFICACIÓN</h1>
              <p>El registro global de combatientes estará disponible próximamente.</p>
              <div className="coming-soon">GLOBAL LEADERBOARD <span>EN DESARROLLO</span></div>
              <button className="back-button" onClick={() => openPanel("home")}>← VOLVER AL INICIO</button>
            </div>
          )}

          {panel === "settings" && (
            <div className="info-panel">
              <span className="panel-tag">SISTEMA // 03</span>
              <h1 className="section-title">CONFIGURACIÓN</h1>
              <div className="setting-row">
                <span>EFECTOS DE SONIDO</span>
                <button className="toggle" onClick={() => setSound(!sound)}>
                  {sound ? "ACTIVADOS" : "DESACTIVADOS"}
                </button>
              </div>
              <p className="settings-note">Más opciones estarán disponibles en próximas versiones.</p>
              <button className="back-button" onClick={() => openPanel("home")}>← VOLVER AL INICIO</button>
            </div>
          )}
        </div>

        <div className="soldier-scene" aria-label="Soldado futurista ROXS">
          <div className="soldier-aura" />
          <div className="soldier">
            <div className="soldier-backpack" />
            <div className="soldier-head">
              <div className="helmet-glass" />
              <div className="helmet-light" />
            </div>
            <div className="soldier-neck" />
            <div className="soldier-body">
              <div className="chest-light" />
              <div className="chest-mark">R</div>
            </div>
            <div className="soldier-arm arm-left" />
            <div className="soldier-arm arm-right" />
            <div className="soldier-rifle">
              <span />
            </div>
            <div className="soldier-leg leg-left" />
            <div className="soldier-leg leg-right" />
          </div>
          <div className="soldier-caption">UNIT 001 // ROXS</div>
        </div>

        <div className="side-coordinate">
          09° 42&apos; 18.6&quot; N<br />SECTOR ORION
        </div>

        <div className="vertical-label">HUMANITY&apos;S LAST DEFENSE</div>

        {missionStarted && (
          <div className="mission-modal">
            <div className="modal-card">
              <span className="panel-tag">MISIÓN 001 // ORION-09</span>
              <h2>¿ESTÁS LISTO?</h2>
              <p>La misión de combate estará disponible en la siguiente fase de desarrollo.</p>
              <button className="play-button" onClick={() => setMissionStarted(false)}>
                ENTENDIDO
              </button>
            </div>
          </div>
        )}
      </section>

      <footer className="bottom-bar">
        <div className="footer-left">
          <span className="footer-indicator" />
          <span>ROXS DEFENSE SYSTEMS</span>
        </div>
        <span className="footer-center">EARTH COLONY // YEAR 2189</span>
        <button className="settings-button" onClick={() => openPanel("settings")}>
          <span>⚙</span> CONFIGURACIÓN
        </button>
      </footer>
    </main>
  );
}