// Minuteur Pomodoro en ligne — thème clair/sombre, menu mobile et logique du minuteur.
// Script autonome partagé par /minuteur-pomodoro-en-ligne/ et /en/pomodoro-timer/.
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const LANG =
    (document.documentElement.lang || "fr").slice(0, 2).toLowerCase() === "en"
      ? "en"
      : "fr";

  // Libellés d'interface selon la langue de la page.
  const I18N = {
    fr: {
      themeOn: "Activer le mode sombre",
      themeOff: "Désactiver le mode sombre",
      menuOpen: "Ouvrir le menu",
      menuClose: "Fermer le menu",
    },
    en: {
      themeOn: "Enable dark mode",
      themeOff: "Disable dark mode",
      menuOpen: "Open menu",
      menuClose: "Close menu",
    },
  };
  const T = I18N[LANG];

  // Thème clair / sombre : mémorisé, sinon suit la préférence système.
  const THEME_KEY = "sisyphus-theme";
  const themeToggle = $("theme-toggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");

  function storedTheme() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  }

  function applyTheme(theme, persist = false) {
    const dark = theme === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = dark ? "dark" : "light";
    if (themeMeta) themeMeta.content = dark ? "#14110f" : "#f3f1ee";
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(dark));
      themeToggle.title = dark ? T.themeOff : T.themeOn;
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, root.dataset.theme);
      } catch {
        // Stockage indisponible (navigation privée) : le thème reste actif pour la page.
      }
    }
  }

  applyTheme(root.dataset.theme === "dark" ? "dark" : "light");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });
  }
  darkQuery.addEventListener?.("change", (event) => {
    if (!storedTheme()) applyTheme(event.matches ? "dark" : "light");
  });

  // En-tête : ajoute une ombre dès que la page défile.
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Menu mobile : fermeture au clavier, au clic extérieur et au changement de taille.
  const menuToggle = $("menu-toggle");
  const siteLinks = $("site-links");
  function setMenu(open) {
    if (!header || !menuToggle) return;
    header.classList.toggle("menu-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    const label = open ? T.menuClose : T.menuOpen;
    menuToggle.setAttribute("aria-label", label);
    menuToggle.title = label;
  }
  if (header && menuToggle && siteLinks) {
    menuToggle.addEventListener("click", () => {
      setMenu(!header.classList.contains("menu-open"));
    });
    siteLinks.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && header.classList.contains("menu-open")) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (
        header.classList.contains("menu-open") &&
        !header.contains(event.target)
      ) {
        setMenu(false);
      }
    });
    matchMedia("(max-width: 960px)").addEventListener?.("change", (event) => {
      if (!event.matches) setMenu(false);
    });
  }

  // ---------------------------------------------------------------------------
  // Minuteur Pomodoro
  // ---------------------------------------------------------------------------

  const card = $("pomodoro-timer");
  if (!card) return;

  const TT = {
    fr: {
      modes: { focus: "Concentration", short: "Pause courte", long: "Pause longue" },
      start: "Démarrer",
      pause: "Pause",
      resume: "Reprendre",
      cycle: (n, total) => `Session ${n}/${total}`,
      started: (label) => `${label} : c'est parti.`,
      resumed: (label) => `${label} : reprise en cours.`,
      paused: "En pause.",
      ready: (min) => `Prêt pour une session de ${min} minutes.`,
      settingsSaved: "Réglages enregistrés.",
      switched: (label) => `Mode : ${label}.`,
      resetDone: "Minuteur réinitialisé.",
      skipped: (label) => `Passage à : ${label}.`,
      focusDone: "Session terminée ! Place à la pause.",
      longDone: "Session terminée ! Offrez-vous une pause longue.",
      breakDone: "Pause terminée. Prêt pour une nouvelle session ?",
      notifyTitle: "Minuteur Pomodoro — Sisyphus",
      notifyFocus: "Session de concentration terminée : place à la pause.",
      notifyLong: "Session terminée : offrez-vous une pause longue.",
      notifyBreak: "Pause terminée : prêt à vous reconcentrer ?",
    },
    en: {
      modes: { focus: "Focus", short: "Short break", long: "Long break" },
      start: "Start",
      pause: "Pause",
      resume: "Resume",
      cycle: (n, total) => `Session ${n}/${total}`,
      started: (label) => `${label}: here we go.`,
      resumed: (label) => `${label}: resumed.`,
      paused: "Paused.",
      ready: (min) => `Ready for a ${min}-minute session.`,
      settingsSaved: "Settings saved.",
      switched: (label) => `Mode: ${label}.`,
      resetDone: "Timer reset.",
      skipped: (label) => `Next up: ${label}.`,
      focusDone: "Session complete! Time for a break.",
      longDone: "Session complete! Enjoy a long break.",
      breakDone: "Break over. Ready for another session?",
      notifyTitle: "Pomodoro timer — Sisyphus",
      notifyFocus: "Focus session complete: time for a break.",
      notifyLong: "Session complete: enjoy a long break.",
      notifyBreak: "Break over: ready to focus again?",
    },
  };
  const L = TT[LANG];

  const modeButtons = [...card.querySelectorAll(".tm-mode")];
  const timeEl = $("tm-time");
  const phaseEl = $("tm-phase");
  const cycleEl = $("tm-cycle");
  const startBtn = $("tm-start");
  const resetBtn = $("tm-reset");
  const skipBtn = $("tm-skip");
  const statusEl = $("tm-status");
  const ringEl = $("tm-ring");
  const taskInput = $("tm-task");
  const focusInput = $("tm-focus");
  const shortInput = $("tm-short");
  const longInput = $("tm-long");
  const roundsInput = $("tm-rounds");
  const soundInput = $("tm-sound");
  const autoInput = $("tm-auto");
  const notifyBtn = $("tm-notify");
  const todaySessionsEl = $("tm-today-sessions");
  const todayMinutesEl = $("tm-today-minutes");
  const totalSessionsEl = $("tm-total-sessions");
  const iconUrl = card.dataset.icon || "128x128.png";

  const SETTINGS_KEY = "sisyphus-timer-settings-v1";
  const STATS_KEY = "sisyphus-timer-stats-v1";
  const STATE_KEY = "sisyphus-timer-state-v1";
  const TASK_KEY = "sisyphus-timer-task-v1";

  const CIRC = 2 * Math.PI * 116;

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Stockage indisponible : le minuteur continue de fonctionner pour la page.
    }
  }
  function clamp(value, min, max, fallback) {
    // N'accepte que des nombres ou des chaînes non vides : un champ vidé
    // ("" → 0) ou une valeur JSON aberrante (1e400 → Infinity) retombe sur
    // la valeur par défaut au lieu d'être converti en butée.
    if (typeof value !== "number" && typeof value !== "string") return fallback;
    if (typeof value === "string" && value.trim() === "") return fallback;
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const rawSettings = read(SETTINGS_KEY, {}) || {};
  const settings = {
    focus: clamp(rawSettings.focus, 1, 180, 25),
    short: clamp(rawSettings.short, 1, 60, 5),
    long: clamp(rawSettings.long, 1, 120, 15),
    rounds: clamp(rawSettings.rounds, 2, 12, 4),
    sound: rawSettings.sound !== false,
    autoBreaks: rawSettings.autoBreaks !== false,
  };

  const rawStats = read(STATS_KEY, {}) || {};
  const stats = {
    day: typeof rawStats.day === "string" ? rawStats.day : todayKey(),
    todaySessions: clamp(rawStats.todaySessions, 0, 1000000, 0),
    todayMinutes: clamp(rawStats.todayMinutes, 0, 100000000, 0),
    totalSessions: clamp(rawStats.totalSessions, 0, 1000000, 0),
    totalMinutes: clamp(rawStats.totalMinutes, 0, 100000000, 0),
  };
  if (stats.day !== todayKey()) {
    stats.day = todayKey();
    stats.todaySessions = 0;
    stats.todayMinutes = 0;
  }

  let mode = "focus";
  let running = false;
  let remaining = settings.focus * 60;
  let endAt = null;
  let timerId = null;
  const baseTitle = document.title;

  function durationOf(m) {
    if (m === "short") return settings.short * 60;
    if (m === "long") return settings.long * 60;
    return settings.focus * 60;
  }
  function formatTime(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  function phaseLabel() {
    return L.modes[mode];
  }

  function saveStats() {
    const today = todayKey();
    if (stats.day !== today) {
      stats.day = today;
      stats.todaySessions = 0;
      stats.todayMinutes = 0;
    }
    write(STATS_KEY, stats);
  }
  function persistState() {
    write(STATE_KEY, { mode, running, endAt, remaining });
  }

  function renderStats() {
    if (todaySessionsEl) {
      todaySessionsEl.textContent = String(stats.todaySessions);
    }
    if (todayMinutesEl) {
      todayMinutesEl.textContent = String(stats.todayMinutes);
    }
    if (totalSessionsEl) {
      totalSessionsEl.textContent = String(stats.totalSessions);
    }
  }

  function renderTime() {
    const total = durationOf(mode);
    const safeRemaining = Math.max(0, Math.min(remaining, total));
    if (timeEl) timeEl.textContent = formatTime(safeRemaining);
    if (ringEl) {
      ringEl.style.strokeDashoffset = String(CIRC * (1 - safeRemaining / total));
    }
    document.title = running
      ? `${formatTime(safeRemaining)} · ${phaseLabel()} — ${baseTitle}`
      : baseTitle;
  }

  function render() {
    card.dataset.mode = mode;
    for (const btn of modeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    }
    if (cycleEl) {
      const position = (stats.totalSessions % settings.rounds) + 1;
      cycleEl.textContent =
        mode === "focus" ? L.cycle(position, settings.rounds) : phaseLabel();
    }
    if (phaseEl) phaseEl.textContent = phaseLabel();
    if (startBtn) {
      const fresh = !running && remaining >= durationOf(mode);
      startBtn.textContent = running
        ? L.pause
        : fresh
          ? L.start
          : L.resume;
    }
    renderTime();
  }

  function announce(message) {
    if (!statusEl) return;
    statusEl.textContent = message;
  }

  function stopTicker() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startTicker() {
    stopTicker();
    timerId = setInterval(() => {
      if (!running || endAt === null) return;
      const secs = Math.ceil((endAt - Date.now()) / 1000);
      if (secs <= 0) {
        remaining = 0;
        renderTime();
        finishPhase(false);
        return;
      }
      if (secs !== remaining) {
        remaining = secs;
        renderTime();
      }
    }, 250);
  }

  // --- Son (Web Audio, aucun fichier externe) et notifications navigateur ---

  let audioCtx = null;
  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      audioCtx = null;
    }
    return audioCtx;
  }
  function beep(kind) {
    if (!settings.sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const notes =
        kind === "focus"
          ? [
              [880, 0],
              [1108.73, 0.18],
              [1318.51, 0.36],
            ]
          : [
              [783.99, 0],
              [1046.5, 0.2],
            ];
      for (const [freq, offset] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      }
    } catch {
      // Audio indisponible : la session continue sans sonnerie.
    }
  }

  function updateNotifyButton() {
    if (!notifyBtn) return;
    const supported = "Notification" in window;
    notifyBtn.hidden = !supported || Notification.permission !== "default";
  }
  function notify(body) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    try {
      new Notification(L.notifyTitle, {
        body,
        icon: iconUrl,
        tag: "sisyphus-timer",
      });
    } catch {
      // Notification refusée ou indisponible : le son prend le relais.
    }
  }
  if (notifyBtn) {
    updateNotifyButton();
    notifyBtn.addEventListener("click", async () => {
      try {
        await Notification.requestPermission();
      } catch {
        // Certains navigateurs refusent sans geste explicite : on ignore.
      }
      updateNotifyButton();
    });
  }

  // --- Commandes ---

  function start() {
    if (running) return;
    ensureAudio();
    const total = durationOf(mode);
    if (remaining <= 0 || remaining > total) remaining = total;
    running = true;
    endAt = Date.now() + remaining * 1000;
    startTicker();
    announce(L.started(phaseLabel()));
    render();
    persistState();
  }

  function pause() {
    if (!running) return;
    if (endAt !== null) {
      remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    }
    running = false;
    endAt = null;
    stopTicker();
    announce(L.paused);
    render();
    persistState();
  }

  function setMode(next) {
    if (!["focus", "short", "long"].includes(next)) return;
    running = false;
    endAt = null;
    stopTicker();
    mode = next;
    remaining = durationOf(mode);
    render();
    persistState();
  }

  function reset() {
    running = false;
    endAt = null;
    stopTicker();
    remaining = durationOf(mode);
    announce(L.resetDone);
    render();
    persistState();
  }

  function skip() {
    if (mode === "focus") {
      const wouldBeLong =
        stats.totalSessions % settings.rounds === settings.rounds - 1;
      setMode(wouldBeLong ? "long" : "short");
    } else {
      setMode("focus");
    }
    announce(L.skipped(phaseLabel()));
  }

  function finishPhase(restored) {
    running = false;
    endAt = null;
    stopTicker();

    if (mode === "focus") {
      const today = todayKey();
      if (stats.day !== today) {
        stats.day = today;
        stats.todaySessions = 0;
        stats.todayMinutes = 0;
      }
      stats.totalSessions += 1;
      stats.todaySessions += 1;
      stats.totalMinutes += settings.focus;
      stats.todayMinutes += settings.focus;
      saveStats();
      renderStats();

      const next = stats.totalSessions % settings.rounds === 0 ? "long" : "short";
      mode = next;
      remaining = durationOf(mode);
      announce(next === "long" ? L.longDone : L.focusDone);
      if (!restored) {
        beep("focus");
        notify(next === "long" ? L.notifyLong : L.notifyFocus);
        if (settings.autoBreaks) {
          running = true;
          endAt = Date.now() + remaining * 1000;
          startTicker();
        }
      }
    } else {
      mode = "focus";
      remaining = durationOf(mode);
      announce(L.breakDone);
      if (!restored) {
        beep("break");
        notify(L.notifyBreak);
      }
    }

    render();
    persistState();
  }

  function applySettings() {
    const previous = { ...settings };
    settings.focus = clamp(focusInput.value, 1, 180, settings.focus);
    settings.short = clamp(shortInput.value, 1, 60, settings.short);
    settings.long = clamp(longInput.value, 1, 120, settings.long);
    settings.rounds = clamp(roundsInput.value, 2, 12, settings.rounds);
    settings.sound = Boolean(soundInput.checked);
    settings.autoBreaks = Boolean(autoInput.checked);

    focusInput.value = settings.focus;
    shortInput.value = settings.short;
    longInput.value = settings.long;
    roundsInput.value = settings.rounds;

    write(SETTINGS_KEY, settings);

    const durationChanged =
      previous.focus !== settings.focus ||
      previous.short !== settings.short ||
      previous.long !== settings.long;

    if (durationChanged) {
      running = false;
      endAt = null;
      stopTicker();
      remaining = durationOf(mode);
      persistState();
    }
    render();
    announce(L.settingsSaved);
  }

  // --- Événements ---

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      if (running) pause();
      else start();
    });
  }
  if (resetBtn) resetBtn.addEventListener("click", reset);
  if (skipBtn) skipBtn.addEventListener("click", skip);

  for (const btn of modeButtons) {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.mode);
      announce(L.switched(phaseLabel()));
    });
  }

  for (const input of [focusInput, shortInput, longInput, roundsInput]) {
    if (input) input.addEventListener("change", applySettings);
  }
  for (const input of [soundInput, autoInput]) {
    if (input) input.addEventListener("change", applySettings);
  }

  if (taskInput) {
    const savedTask = read(TASK_KEY, "");
    if (typeof savedTask === "string") taskInput.value = savedTask.slice(0, 80);
    taskInput.addEventListener("input", () => {
      write(TASK_KEY, taskInput.value.slice(0, 80));
    });
  }

  // Espace : démarrer / mettre en pause (hors champs de formulaire et boutons).
  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" && event.key !== " ") return;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const el = event.target;
    const tag = el && el.tagName ? el.tagName.toLowerCase() : "";
    if (
      ["input", "textarea", "select", "button", "summary", "a"].includes(tag) ||
      (el && el.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    if (running) pause();
    else start();
  });

  // Pause propre quand l'onglet est masqué : le temps restant est recalculé
  // depuis l'horodatage de fin, donc le compte à rebours reste juste.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && running && endAt !== null) {
      const secs = Math.ceil((endAt - Date.now()) / 1000);
      if (secs <= 0) {
        remaining = 0;
        renderTime();
        finishPhase(false);
      } else if (secs !== remaining) {
        remaining = secs;
        renderTime();
      }
    }
  });

  // --- Initialisation ---

  if (focusInput) focusInput.value = settings.focus;
  if (shortInput) shortInput.value = settings.short;
  if (longInput) longInput.value = settings.long;
  if (roundsInput) roundsInput.value = settings.rounds;
  if (soundInput) soundInput.checked = settings.sound;
  if (autoInput) autoInput.checked = settings.autoBreaks;
  if (ringEl) {
    ringEl.style.strokeDasharray = String(CIRC);
  }
  renderStats();

  const savedState = read(STATE_KEY, null);
  let restoredRunning = false;
  let restoredPaused = false;
  let restoredFinished = false;
  if (savedState && typeof savedState === "object") {
    if (["focus", "short", "long"].includes(savedState.mode)) {
      mode = savedState.mode;
    }
    const total = durationOf(mode);
    const savedEndAt = savedState.endAt;
    if (
      savedState.running &&
      typeof savedEndAt === "number" &&
      Number.isFinite(savedEndAt) &&
      savedEndAt > 0
    ) {
      // Borne l'horodatage à la durée restante maximale du mode : un état
      // corrompu ou une horloge modifiée ne peut pas bloquer le minuteur.
      const cappedEndAt = Math.min(savedEndAt, Date.now() + total * 1000);
      const secs = Math.ceil((cappedEndAt - Date.now()) / 1000);
      if (secs > 0) {
        running = true;
        endAt = cappedEndAt;
        remaining = Math.min(secs, total);
        restoredRunning = true;
      } else {
        remaining = 0;
        finishPhase(true);
        restoredFinished = true;
      }
    } else if (
      typeof savedState.remaining === "number" &&
      Number.isFinite(savedState.remaining) &&
      savedState.remaining > 0
    ) {
      remaining = Math.min(savedState.remaining, total);
      restoredPaused = remaining < total;
    } else {
      remaining = total;
    }
  } else {
    remaining = durationOf(mode);
  }

  if (restoredRunning) {
    startTicker();
    persistState();
    announce(L.resumed(phaseLabel()));
  } else if (restoredPaused) {
    announce(L.paused);
  } else if (!restoredFinished) {
    announce(
      mode === "focus" ? L.ready(settings.focus) : L.switched(phaseLabel()),
    );
  }
  render();
})();
