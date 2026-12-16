
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

type Player = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
  facingRight: boolean;
};

type Projectile = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  active: boolean;
  createdAt: number;
};

type Enemy = {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  active: boolean;
  lastUpdate: number;
  type: "ground";
};

type Effect = {
  x: number;
  y: number;
  width: number;
  height: number;
  life: number;
  maxLife: number;
  color: string;
  type: "hit" | "explosion";
};

const WIDTH = 960;
const HEIGHT = 540;
const WORLD_WIDTH = 3600;
const GROUND = 470;

const platforms = [
  { x: 480, y: 390, width: 180 },
  { x: 850, y: 340, width: 200 },
  { x: 1320, y: 390, width: 220 },
  { x: 1780, y: 350, width: 190 },
  { x: 2250, y: 390, width: 220 },
  { x: 2760, y: 335, width: 210 },
  { x: 3200, y: 390, width: 180 },
];

const ENEMY_SPEED = 90;
const ENEMY_WIDTH = 40;
const ENEMY_HEIGHT = 50;
const ENEMY_HP = 3;
const PLAYER_START_HP = 10;
const PLAYER_WIDTH = 42;
const PLAYER_HEIGHT = 68;
const CONTACT_DISTANCE = 30;
const INVULNERABILITY_DURATION = 1000;

const enemiesInitial = [
  { x: 450, y: GROUND - ENEMY_HEIGHT },
  { x: 920, y: GROUND - ENEMY_HEIGHT },
  { x: 1500, y: GROUND - ENEMY_HEIGHT },
  { x: 2300, y: GROUND - ENEMY_HEIGHT },
];

export default function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    const keys = new Set<string>();

    const player: Player = {
      x: 100,
      y: GROUND - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      grounded: true,
      facingRight: true,
    };

    let cameraX = 0;
    let animationId = 0;
    let previousTime = 0;
    let running = true;
    let projectiles: Projectile[] = [];
    let lastShotTime = 0;
    const FIRE_RATE = 200;
    const AMMO_START = 30;
    let ammo = AMMO_START;
    let enemies: Enemy[] = [];
    let effects: Effect[] = [];
    let playerHp = PLAYER_START_HP;
    const maxPlayerHp = PLAYER_START_HP;
    let invulnerableUntil = 0;
    let score = 0;
    let kills = 0;
    let gameOver = false;

    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) {
        event.preventDefault();
      }

      keys.add(key);

      if (key === "j" || key === "k") {
        event.preventDefault();
      }
    };

    const keyUp = (event: KeyboardEvent) => {
      keys.delete(event.key.toLowerCase());
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);

    // Spawn inicial de enemigos
    enemies = enemiesInitial.map((e) => ({
      x: e.x,
      y: e.y,
      width: ENEMY_WIDTH,
      height: ENEMY_HEIGHT,
      vx: 0,
      vy: 0,
      hp: ENEMY_HP,
      maxHp: ENEMY_HP,
      active: true,
      lastUpdate: 0,
      type: "ground",
    }));

    const drawBackground = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, "#061321");
      sky.addColorStop(0.65, "#102b3c");
      sky.addColorStop(1, "#172b34");

      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      if (gameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.fillStyle = "#ff713e";
        ctx.font = "bold 64px Arial";
        ctx.textAlign = "center";
        ctx.fillText("GAME OVER", WIDTH / 2, HEIGHT / 2 - 40);

        ctx.fillStyle = "#d6edf4";
        ctx.font = "18px Arial";
        ctx.fillText(`PUNTUACIÓN FINAL: ${score}`, WIDTH / 2, HEIGHT / 2 + 10);
        ctx.fillText(`ALIENES ELIMINADOS: ${kills}`, WIDTH / 2, HEIGHT / 2 + 40);

        ctx.font = "14px Arial";
        ctx.fillText("Presiona F5 para reiniciar", WIDTH / 2, HEIGHT / 2 + 80);
        ctx.textAlign = "left";
      }

      // Estrellas
      for (let i = 0; i < 90; i++) {
        const x = (i * 137) % WIDTH;
        const y = (i * 71) % 300;

        ctx.fillStyle = i % 3 === 0 ? "#42e8ff" : "#9bb8ca";
        ctx.globalAlpha = 0.35 + (i % 5) * 0.12;
        ctx.fillRect(x, y, 2, 2);
      }

      ctx.globalAlpha = 1;

      // Planeta al fondo
      const planetGlow = ctx.createRadialGradient(
        720, 145, 15, 720, 145, 150
      );
      planetGlow.addColorStop(0, "rgba(49, 194, 222, 0.25)");
      planetGlow.addColorStop(1, "rgba(49, 194, 222, 0)");

      ctx.fillStyle = planetGlow;
      ctx.fillRect(540, 0, 360, 300);

      ctx.beginPath();
      ctx.arc(720, 145, 95, 0, Math.PI * 2);
      ctx.fillStyle = "#183b50";
      ctx.fill();

      ctx.strokeStyle = "rgba(91, 218, 240, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Montañas y estructuras lejanas
      ctx.fillStyle = "#102b39";
      ctx.beginPath();
      ctx.moveTo(0, 390);
      for (let x = 0; x <= WIDTH; x += 80) {
        ctx.lineTo(x, 320 + Math.sin(x * 0.025) * 45);
      }
      ctx.lineTo(WIDTH, HEIGHT);
      ctx.lineTo(0, HEIGHT);
      ctx.fill();

      // Edificios de la colonia
      ctx.fillStyle = "#183441";
      for (let i = 0; i < 12; i++) {
        const x = i * 105 - (cameraX * 0.35) % 105;
        const h = 70 + (i * 37) % 100;

        ctx.fillRect(x, GROUND - h, 65, h);
        ctx.fillStyle = "#245467";
        ctx.fillRect(x + 9, GROUND - h + 14, 8, 5);
        ctx.fillRect(x + 29, GROUND - h + 14, 8, 5);
        ctx.fillStyle = "#183441";
      }
    };

    const drawWorld = () => {
      ctx.save();
      ctx.translate(-cameraX, 0);

      // Suelo
      ctx.fillStyle = "#263c42";
      ctx.fillRect(0, GROUND, WORLD_WIDTH, HEIGHT - GROUND);

      ctx.fillStyle = "#3de3ed";
      ctx.fillRect(0, GROUND, WORLD_WIDTH, 3);

      // Detalles del terreno
      for (let x = 0; x < WORLD_WIDTH; x += 90) {
        ctx.fillStyle = "#42565b";
        ctx.fillRect(x, GROUND + 25, 45, 3);
      }

      // Plataformas
      platforms.forEach((platform) => {
        ctx.fillStyle = "#243d4b";
        ctx.fillRect(
          platform.x,
          platform.y,
          platform.width,
          15
        );

        ctx.fillStyle = "#39ddeb";
        ctx.fillRect(platform.x, platform.y, platform.width, 3);

        ctx.fillStyle = "#536b72";
        ctx.fillRect(platform.x + 12, platform.y + 15, 8, 65);
        ctx.fillRect(
          platform.x + platform.width - 20,
          platform.y + 15,
          8,
          65
        );
      });

      // Señales de la colonia
      [400, 1150, 1900, 2650, 3350].forEach((x) => {
        ctx.fillStyle = "#172f3b";
        ctx.fillRect(x, GROUND - 95, 55, 95);

        ctx.fillStyle = "#ff713e";
        ctx.fillRect(x + 12, GROUND - 80, 30, 5);

        ctx.fillStyle = "#44eaff";
        ctx.fillRect(x + 12, GROUND - 62, 30, 3);
      });

      drawPlayer();

      drawProjectiles();

      drawEnemies();

      drawEffects();

      ctx.restore();
    };

    const drawPlayer = () => {
      const x = player.x;
      const y = player.y;

      // Sombra
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(
        x + 22,
        y + player.height + 3,
        29,
        6,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Mochila
      ctx.fillStyle = "#405b6b";
      ctx.fillRect(x - 7, y + 23, 13, 28);

      // Piernas
      ctx.fillStyle = "#536c7b";
      ctx.fillRect(x + 5, y + 43, 13, 25);
      ctx.fillRect(x + 23, y + 43, 13, 25);

      // Botas
      ctx.fillStyle = "#182c3b";
      ctx.fillRect(x + 2, y + 62, 18, 7);
      ctx.fillRect(x + 22, y + 62, 19, 7);

      // Cuerpo
      ctx.fillStyle = "#526d7c";
      ctx.fillRect(x + 4, y + 20, 34, 29);

      ctx.strokeStyle = "#8bb6c8";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 20, 34, 29);

      // Emblema ROXS
      ctx.fillStyle = "#54edff";
      ctx.fillRect(x + 15, y + 29, 12, 3);

      // Brazos
      ctx.fillStyle = "#526d7c";
      ctx.fillRect(x - 1, y + 23, 9, 25);
      ctx.fillRect(x + 35, y + 23, 9, 23);

      // Casco
      ctx.fillStyle = "#354d60";
      ctx.fillRect(x + 7, y, 29, 24);

      ctx.strokeStyle = "#8bb6c8";
      ctx.strokeRect(x + 7, y, 29, 24);

      // Visor
      ctx.fillStyle = "#27dff5";
      ctx.fillRect(x + 10, y + 9, 24, 7);

      ctx.fillStyle = "#b9faff";
      ctx.fillRect(x + 12, y + 10, 12, 2);

      // Rifle provisional
      ctx.fillStyle = "#243c4d";
      ctx.fillRect(x + 31, y + 35, 33, 6);

      ctx.fillStyle = "#42eaff";
      ctx.fillRect(x + 57, y + 35, 8, 3);
    };

    const drawEnemies = () => {
      enemies.forEach((enemy) => {
        if (!enemy.active) return;

        const x = enemy.x;
        const y = enemy.y;

        // Cuerpo alienígena
        ctx.fillStyle = "#4e3b42";
        ctx.fillRect(x, y, enemy.width, enemy.height);

        // Detalles (ojos)
        ctx.fillStyle = "#e85a3e";
        ctx.fillRect(x + 8, y + 10, 6, 4);
        ctx.fillRect(x + 26, y + 10, 6, 4);

        // Anillos de energía
        ctx.strokeStyle = "#6e4b52";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 20, 32, 12);

        // Glowing core
        ctx.fillStyle = "#e85a3e";
        ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 200) * 0.2;
        ctx.fillRect(x + 14, y + 22, 12, 8);
        ctx.globalAlpha = 1;

        // Barra de vida
        const hpPercent = enemy.hp / enemy.maxHp;
        ctx.fillStyle = "#332b30";
        ctx.fillRect(x, y - 12, enemy.width, 4);
        ctx.fillStyle = "#ff713e";
        ctx.fillRect(x, y - 12, enemy.width * hpPercent, 4);
      });
    };

    const drawEffects = () => {
      effects.forEach((effect) => {
        const alpha = effect.life / effect.maxLife;
        ctx.globalAlpha = alpha;

        if (effect.type === "hit") {
          ctx.fillStyle = effect.color;
          ctx.fillRect(effect.x, effect.y, effect.width, effect.height);
        } else if (effect.type === "explosion") {
          ctx.fillStyle = effect.color;
          ctx.beginPath();
          ctx.arc(effect.x, effect.y, effect.width * alpha, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
      });
    };

    const drawProjectiles = () => {
      projectiles.forEach((proj) => {
        if (!proj.active) return;

        // Efecto de estela
        ctx.fillStyle = "rgba(66, 234, 255, 0.2)";
        ctx.fillRect(proj.x - proj.vx * 0.01, proj.y, proj.width + 8, proj.height);

        // Cuerpo del proyectil (plasma)
        const glow = ctx.createLinearGradient(proj.x, proj.y, proj.x + proj.width, proj.y);
        glow.addColorStop(0, "#42eaff");
        glow.addColorStop(0.5, "#eaffff");
        glow.addColorStop(1, "#42eaff");

        ctx.fillStyle = glow;
        ctx.fillRect(proj.x, proj.y, proj.width, proj.height);

        // Brillo central
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(proj.x + 3, proj.y + 1, 4, 2);
      });
    };

    const update = (delta: number) => {
      const speed = 250;
      const gravity = 1500;
      const jumpForce = 570;
      const projectileSpeed = 320;

      const previousBottom = player.y + player.height;

      player.vx = 0;

      if (keys.has("arrowright") || keys.has("d")) {
        player.vx = speed;
        player.facingRight = true;
      }

      if (keys.has("arrowleft") || keys.has("a")) {
        player.vx = -speed;
        player.facingRight = false;
      }

      player.x += player.vx * delta;
      player.x = Math.max(0, Math.min(WORLD_WIDTH - player.width, player.x));

      if (
        (keys.has(" ") || keys.has("arrowup") || keys.has("w")) &&
        player.grounded
      ) {
        player.vy = -jumpForce;
        player.grounded = false;
      }

      player.vy += gravity * delta;
      player.y += player.vy * delta;
      player.grounded = false;

      // Colisión con el suelo
      if (player.y + player.height >= GROUND) {
        player.y = GROUND - player.height;
        player.vy = 0;
        player.grounded = true;
      }

      // Colisión con plataformas
      platforms.forEach((platform) => {
        const currentBottom = player.y + player.height;
        const overlaps =
          player.x + player.width > platform.x &&
          player.x < platform.x + platform.width;

        if (
          overlaps &&
          player.vy >= 0 &&
          previousBottom <= platform.y &&
          currentBottom >= platform.y
        ) {
          player.y = platform.y - player.height;
          player.vy = 0;
          player.grounded = true;
        }
      });

      // Cámara que sigue al personaje
      cameraX = Math.max(
        0,
        Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.35)
      );

      // Disparo
      const currentTime = Date.now();
      const isShooting = keys.has("j") || keys.has("k");
      const canShoot = currentTime - lastShotTime >= FIRE_RATE;

      if (isShooting && canShoot && ammo > 0) {
        const dir = player.facingRight ? 1 : -1;
        const startX = player.facingRight ? player.x + player.width + 5 : player.x - 12;
        const startY = player.y + 37;

        projectiles.push({
          x: startX,
          y: startY,
          vx: dir * projectileSpeed,
          vy: 0,
          width: 12,
          height: 4,
          active: true,
          createdAt: currentTime,
        });

        lastShotTime = currentTime;
        ammo--;
      }

      // Actualizar proyectiles
      projectiles.forEach((proj) => {
        proj.x += proj.vx * delta;
      });

      // Colisión proyectiles ↔ enemigos
      projectiles.forEach((proj) => {
        if (!proj.active) return;

        enemies.forEach((enemy) => {
          if (!enemy.active) return;

          const overlap =
            proj.x < enemy.x + enemy.width &&
            proj.x + proj.width > enemy.x &&
            proj.y < enemy.y + enemy.height &&
            proj.y + proj.height > enemy.y;

          if (overlap) {
            enemy.hp--;
            proj.active = false;
            score += 10;

            // Efecto de impacto
            effects.push({
              x: proj.x,
              y: proj.y,
              width: 6,
              height: 6,
              life: 10,
              maxLife: 10,
              color: "#42eaff",
              type: "hit",
            });

            if (enemy.hp <= 0) {
              enemy.active = false;
              kills++;
              score += 50;

              // Efecto de explosión
              effects.push({
                x: enemy.x + enemy.width / 2,
                y: enemy.y + enemy.height / 2,
                width: 30,
                height: 0,
                life: 20,
                maxLife: 20,
                color: "#e85a3e",
                type: "explosion",
              });
            }
          }
        });
      });

      // Limpiar proyectiles fuera de límites
      projectiles = projectiles.filter(
        (proj) => proj.x > -50 && proj.x < WORLD_WIDTH + 50
      );

      // Actualizar enemigos
      enemies.forEach((enemy) => {
        if (!enemy.active) return;

        // Persecución hacia el jugador
        const dir = player.x > enemy.x ? 1 : -1;
        enemy.vx = dir * ENEMY_SPEED;
        enemy.x += enemy.vx * delta;

        // Gravedad
        enemy.vy += gravity * delta;
        enemy.y += enemy.vy * delta;

        // Colisión con el suelo
        if (enemy.y + enemy.height >= GROUND) {
          enemy.y = GROUND - enemy.height;
          enemy.vy = 0;
        }

        // Colisión con plataformas
        platforms.forEach((platform) => {
          const currentBottom = enemy.y + enemy.height;
          const overlaps =
            enemy.x + enemy.width > platform.x &&
            enemy.x < platform.x + platform.width;

          if (
            overlaps &&
            enemy.vy >= 0 &&
            enemy.y + enemy.height <= platform.y + 10 &&
            currentBottom >= platform.y
          ) {
            enemy.y = platform.y - enemy.height;
            enemy.vy = 0;
          }
        });
      });

      // Limpiar enemigos muertos
      enemies = enemies.filter((enemy) => enemy.active);

      // Actualizar efectos
      effects.forEach((effect) => {
        effect.life--;
      });
      effects = effects.filter((effect) => effect.life > 0);

      // Colisión enemigos ↔ jugador
      const now = Date.now();
      enemies.forEach((enemy) => {
        if (!enemy.active) return;

        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (
          dist < CONTACT_DISTANCE &&
          player.x + player.width > enemy.x &&
          player.x < enemy.x + enemy.width &&
          player.y + player.height > enemy.y &&
          player.y < enemy.y + enemy.height
        ) {
          if (now > invulnerableUntil) {
            playerHp--;
            invulnerableUntil = now + INVULNERABILITY_DURATION;

            // Efecto de daño al jugador
            effects.push({
              x: player.x + player.width / 2,
              y: player.y + player.height / 2,
              width: 20,
              height: 20,
              life: 15,
              maxLife: 15,
              color: "#ff713e",
              type: "hit",
            });

            if (playerHp <= 0) {
              playerHp = 0;
              running = false;
              gameOver = true;
            }
          }
        }
      });
    };

    const drawHud = () => {
      ctx.fillStyle = "rgba(3, 13, 24, 0.8)";
      ctx.fillRect(18, 18, 250, 62);

      ctx.strokeStyle = "#35dff3";
      ctx.strokeRect(18, 18, 250, 62);

      ctx.fillStyle = "#4ceaff";
      ctx.font = "bold 15px Arial";
      ctx.fillText("ROXS // UNIT 001", 32, 43);

      ctx.fillStyle = "#d6edf4";
      ctx.font = "12px Arial";
      ctx.fillText("SECTOR ORION-09", 32, 64);

      ctx.fillStyle = "#d6edf4";
      ctx.fillText("DESPLAZAMIENTO", WIDTH - 170, 34);

      ctx.fillStyle = "#4ceaff";
      ctx.fillRect(
        WIDTH - 170,
        45,
        Math.min(140, (player.x / WORLD_WIDTH) * 140),
        5
      );

      // Munición
      ctx.fillStyle = "#ff713e";
      ctx.font = "bold 14px Arial";
      ctx.fillText(`MUNICIÓN: ${ammo} / ${AMMO_START}`, 200, HEIGHT - 24);

      // Vida
      ctx.fillStyle = "#ff713e";
      ctx.font = "bold 14px Arial";
      ctx.fillText(`VIDA: ${playerHp} / ${maxPlayerHp}`, 32, HEIGHT - 24);

      // Score
      ctx.fillStyle = "#d6edf4";
      ctx.font = "14px Arial";
      ctx.fillText(`PUNTOS: ${score}`, WIDTH - 220, 43);

      // Kills
      ctx.fillStyle = "#ff713e";
      ctx.fillText(`ALIENES: ${kills}`, WIDTH - 220, 64);

      // Indicador de invulnerabilidad
      if (Date.now() < invulnerableUntil) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(32, HEIGHT - 42, 150, 18);
      }
    };

    const frame = (time: number) => {
      if (!running) return;

      const delta = previousTime
        ? Math.min((time - previousTime) / 1000, 0.033)
        : 0;

      previousTime = time;

      update(delta);

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawBackground();
      drawWorld();
      drawHud();

      animationId = window.requestAnimationFrame(frame);
    };

    animationId = window.requestAnimationFrame(frame);

    return () => {
      running = false;
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, []);

  const restartGame = () => {
    window.location.reload();
  };

  const press = (key: string) => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true })
    );
  };

  const release = (key: string) => {
    window.dispatchEvent(
      new KeyboardEvent("keyup", { key, bubbles: true })
    );
  };

  const handleShootPress = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    press("j");
  };

  const handleShootRelease = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    release("j");
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#050d17",
        color: "#e8faff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ width: "100%", maxWidth: "960px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ color: "#43e9fa", fontWeight: 800, letterSpacing: "3px" }}>
              ROXS: ALIEN STRIKE
            </div>
            <small style={{ color: "#829ba9" }}>
              MISIÓN 001 // COLONIA ORION-09
            </small>
          </div>

          <Link
            href="/"
            style={{
              color: "#48e9fa",
              textDecoration: "none",
              fontSize: "13px",
            }}
          >
            ← VOLVER AL MENÚ
          </Link>
        </div>

        <div
          style={{
            border: "1px solid #2c8195",
            boxShadow: "0 0 28px rgba(40, 210, 240, 0.13)",
            overflow: "hidden",
          }}
        >
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              background: "#071522",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            marginTop: "15px",
            color: "#a9c2ce",
            fontSize: "12px",
          }}
        >
          <span>PC: A / D o ← / → para moverte</span>
          <span>ESPACIO o W para saltar</span>
          <span>J o K para disparar</span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "18px",
            marginTop: "22px",
          }}
        >
          {[
            { label: "←", key: "ArrowLeft" },
            { label: "↑ SALTAR", key: " " },
            { label: "→", key: "ArrowRight" },
          ].map((control) => (
            <button
              key={control.key}
              onPointerDown={(event) => {
                event.preventDefault();
                press(control.key);
              }}
              onPointerUp={() => release(control.key)}
              onPointerLeave={() => release(control.key)}
              onPointerCancel={() => release(control.key)}
              style={{
                minWidth: "76px",
                padding: "14px",
                background: "#102c3b",
                border: "1px solid #36cfe5",
                color: "#65efff",
                fontWeight: 800,
                cursor: "pointer",
                touchAction: "none",
              }}
            >
              {control.label}
            </button>
          ))}
          <button
            onPointerDown={handleShootPress}
            onPointerUp={handleShootRelease}
            onPointerLeave={handleShootRelease}
            onPointerCancel={handleShootRelease}
            style={{
              minWidth: "96px",
              padding: "14px 20px",
              background: "#1a2f40",
              border: "1px solid #ff713e",
              color: "#ff9a6e",
              fontWeight: 800,
              cursor: "pointer",
              touchAction: "none",
            }}
          >
            DISPARAR
          </button>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: "22px",
          }}
        >
          <button
            onClick={restartGame}
            style={{
              padding: "10px 20px",
              background: "#1a2f40",
              border: "1px solid #d6edf4",
              color: "#d6edf4",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            REINICIAR JUEGO
          </button>
        </div>

        <p
          style={{
            textAlign: "center",
            color: "#607c8c",
            fontSize: "11px",
            marginTop: "18px",
          }}
        >
          PROTOTIPO JUGABLE // MOTOR CANVAS 2D
        </p>
      </div>
    </main>
  );
}
