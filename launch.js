const launchTime = Date.UTC(2027, 9, 30, 18, 30, 0);
const launchTimezone = "Ciudad de México";
const root = document.documentElement;
const localPreviewAllowed =
  window.location.protocol === "file:" ||
  ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const searchParams = new URLSearchParams(window.location.search);
const requestedSimulation = Number(searchParams.get("simular"));
const isSimulation =
  localPreviewAllowed &&
  searchParams.has("simular") &&
  Number.isInteger(requestedSimulation) &&
  requestedSimulation >= 1 &&
  requestedSimulation <= 3600;
const simulationUnlockKey = "ecos-del-mas-alla-simulation-unlocked";
const simulationUnlockPending =
  localPreviewAllowed && sessionStorage.getItem(simulationUnlockKey) === "true";
if (simulationUnlockPending) {
  sessionStorage.removeItem(simulationUnlockKey);
}
const targetTime = isSimulation ? Date.now() + requestedSimulation * 1000 : launchTime;

const createLaunchScreen = () => {
  const screen = document.createElement("main");
  screen.className = "launch-screen";
  screen.setAttribute("aria-labelledby", "launch-title");
  screen.innerHTML = `
    <div class="launch-backdrop" aria-hidden="true">
      <span class="launch-petal launch-petal-one"></span>
      <span class="launch-petal launch-petal-two"></span>
      <span class="launch-petal launch-petal-three"></span>
      <img class="launch-figure launch-figure-catrina" src="catrina-1.png" alt="">
      <img class="launch-figure launch-figure-catrin" src="catrin-1.png" alt="">
    </div>
    <section class="launch-card">
      <img class="launch-hero-logo" src="logo.png" alt="Símbolo de LN Studio">
      <div class="launch-copy">
        <p class="launch-eyebrow">Una experiencia para recordar</p>
        <h1 class="launch-title-logo" id="launch-title"><span class="cover-title-fallback">Ecos del más allá</span><img src="ecos-del-mas-alla-logo.png" alt="" aria-hidden="true"></h1>
        <p class="launch-intro">La música mantiene vivos los recuerdos.<br>Nos encontramos muy pronto.</p>
        <p class="launch-countdown-label">El lanzamiento comienza en</p>
        <div class="launch-countdown" aria-label="Cuenta regresiva" aria-live="off">
          <div class="launch-countdown-unit"><span data-days>000</span><small>días</small></div>
          <span class="launch-countdown-separator" aria-hidden="true">:</span>
          <div class="launch-countdown-unit"><span data-hours>00</span><small>horas</small></div>
          <span class="launch-countdown-separator" aria-hidden="true">:</span>
          <div class="launch-countdown-unit"><span data-minutes>00</span><small>minutos</small></div>
          <span class="launch-countdown-separator" aria-hidden="true">:</span>
          <div class="launch-countdown-unit"><span data-seconds>00</span><small>segundos</small></div>
        </div>
        <p class="launch-date">${isSimulation ? `Simulación local · ${requestedSimulation} s` : `30 de octubre de 2027 <span>·</span> 12:30 p. m.`}<br><small>${isSimulation ? "La fecha oficial no cambia" : launchTimezone}</small></p>
        <button class="launch-audio-button" type="button" aria-pressed="false">♫ Escuchar música</button>
        <p class="launch-audio-status" data-launch-audio-status aria-live="polite"></p>
        <p class="launch-footer">Una ofrenda musical de LN Studio</p>
        <audio class="launch-audio" preload="none" loop src="index.mp3"></audio>
      </div>
    </section>
  `;
  document.body.append(screen);

  const audio = screen.querySelector(".launch-audio");
  const audioButton = screen.querySelector(".launch-audio-button");
  const audioStatus = screen.querySelector("[data-launch-audio-status]");

  audioButton.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      audioButton.textContent = "♫ Escuchar música";
      audioButton.setAttribute("aria-pressed", "false");
      audioStatus.textContent = "";
      return;
    }

    try {
      await audio.play();
      audioButton.textContent = "♫ Pausar música";
      audioButton.setAttribute("aria-pressed", "true");
      audioStatus.textContent = "";
    } catch {
      audioStatus.textContent = "No se pudo reproducir index.mp3. Comprueba que el archivo esté disponible.";
    }
  });

  return { screen, audio };
};

const updateCountdown = (screen) => {
  const remaining = Math.max(0, targetTime - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const formatUnit = (value, digits) =>
    value === 0 ? "--" : String(value).padStart(digits, "0");

  screen.querySelector("[data-days]").textContent = formatUnit(days, 3);
  screen.querySelector("[data-hours]").textContent = formatUnit(hours, 2);
  screen.querySelector("[data-minutes]").textContent = formatUnit(minutes, 2);
  screen.querySelector("[data-seconds]").textContent = formatUnit(seconds, 2);
  return remaining;
};

const shouldShowLaunchScreen =
  !simulationUnlockPending &&
  Date.now() < targetTime &&
  (!localPreviewAllowed || isSimulation);

if (shouldShowLaunchScreen) {
  root.classList.add("launch-locked");

  document.addEventListener("DOMContentLoaded", () => {
    const { screen, audio } = createLaunchScreen();
    document.querySelectorAll("audio").forEach((element) => {
      if (element !== audio) {
        element.pause();
      }
    });

    const unlock = () => {
      audio.pause();
      window.clearInterval(countdownInterval);
      screen.classList.add("is-exiting");
      const transitionDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
      window.setTimeout(() => {
        if (isSimulation) {
          sessionStorage.setItem(simulationUnlockKey, "true");
          const destination = new URL(window.location.href);
          destination.searchParams.delete("simular");
          window.location.replace(destination.href);
          return;
        }

        screen.remove();
        root.classList.remove("launch-locked");
        window.location.reload();
      }, transitionDuration);
    };

    const countdownInterval = window.setInterval(() => {
      if (updateCountdown(screen) === 0) {
        unlock();
      }
    }, 1000);

    updateCountdown(screen);
  }, { once: true });
}
