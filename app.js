// Mettez ici l'adresse de votre dépôt : tous les boutons GitHub l'utiliseront.
const REPO = "https://github.com/Sisyphus-System/Sisyphus";
if (REPO) document.querySelectorAll(".gh").forEach((a) => (a.href = REPO));

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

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
    themeToggle.title = dark
      ? "Désactiver le mode sombre"
      : "Activer le mode sombre";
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

// Menu mobile : bouton accessible, fermeture au clavier, au clic extérieur et au changement de taille.
const menuToggle = $("menu-toggle");
const siteLinks = $("site-links");
function setMenu(open) {
  if (!header || !menuToggle) return;
  header.classList.toggle("menu-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  const label = open ? "Fermer le menu" : "Ouvrir le menu";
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
  const mobileQuery = matchMedia("(max-width: 880px)");
  mobileQuery.addEventListener?.("change", (event) => {
    if (!event.matches) setMenu(false);
  });
}

// Bouton « Copier » du bloc de commandes (page d'accueil).
const copyBtn = $("copy-code");
if (copyBtn) {
  const copyLabel = $("copy-label");
  const copyStatus = $("copy-status");
  const cloneCode = $("clone-code");
  let copyReset = null;
  copyBtn.onclick = async () => {
    const text = cloneCode.textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // Repli pour les contextes non sécurisés (file://, http://).
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    clearTimeout(copyReset);
    copyLabel.textContent = ok ? "Copié !" : "Copie impossible";
    copyBtn.setAttribute("aria-label", ok ? "Commandes copiées" : "Copie impossible");
    copyBtn.classList.toggle("done", ok);
    if (copyStatus) {
      copyStatus.textContent = ok
        ? "Commandes copiées dans le presse-papiers."
        : "La copie automatique a échoué. Sélectionnez les commandes à la main.";
    }
    copyReset = setTimeout(() => {
      copyLabel.textContent = "Copier";
      copyBtn.setAttribute("aria-label", "Copier les commandes");
      copyBtn.classList.remove("done");
      if (copyStatus) copyStatus.textContent = "";
    }, 2500);
  };
}

// Hero : met en pause les illustrations animées lorsqu'elles quittent l'écran.
const hero = document.querySelector(".hero");
if (hero && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    hero.classList.toggle("is-offscreen", !entry.isIntersecting);
  }).observe(hero);
}

// Page Releases : lit les releases GitHub et associe chaque fichier à son bouton.
const slug = REPO.replace(/^https:\/\/github\.com\//, "").replace(
  /(\.git)?\/?$/,
  "",
);
const kinds = {
  win64: (f) =>
    /(amd64|x64|x86_64)/i.test(f) &&
    /\.(exe|msi|zip)$/i.test(f) &&
    !/linux|appimage|darwin|mac/i.test(f),
  winarm: (f) =>
    /(arm64|aarch64)/i.test(f) &&
    /\.(exe|msi|zip)$/i.test(f) &&
    !/linux|darwin|mac/i.test(f),
  appimage: (f) => /\.appimage$/i.test(f) && !/(arm64|aarch64)/i.test(f),
  appimagearm: (f) =>
    /\.appimage$/i.test(f) && /(arm64|aarch64)/i.test(f),
};
const downloadIds = Object.keys(kinds).filter((id) => $(id));
// Canaux : nightly (tag contenant « nightly »), beta (beta/alpha/rc/preview ou
// release marquée prerelease) et stable (le reste).
const CHANNELS = { stable: "Stable", beta: "Beta", nightly: "Nightly" };
const channelOf = (x) => {
  const tag = (x.tag_name || "").toLowerCase();
  if (/nightly/.test(tag)) return "nightly";
  if (/(^|[-_.])(beta|alpha|rc|preview)/.test(tag) || x.prerelease)
    return "beta";
  return "stable";
};
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

let releases = [];
let channel = "stable";

const labels = {};
for (const id of downloadIds) {
  labels[id] = $(id).textContent;
  $(id).href = REPO ? REPO.replace(/\/$/, "") + "/releases" : "#releases";
}

function renderChannels() {
  [...$("channels").children].forEach((b) => {
    const c = b.dataset.channel;
    const n = releases.filter((x) => channelOf(x) === c).length;
    b.textContent = CHANNELS[c] + (n ? ` (${n})` : "");
    b.setAttribute("aria-pressed", c === channel);
  });
}

function renderChannel() {
  const repoUrl = REPO ? REPO.replace(/\/$/, "") : "";
  const list = releases.filter((x) => channelOf(x) === channel);
  const latest = list[0];
  const name = CHANNELS[channel];
  if (latest) {
    const date = latest.published_at || latest.created_at;
    $("latest").textContent =
      `Canal ${name} : ${latest.tag_name}` +
      (date ? ` — ${dateFormat.format(new Date(date))}` : "");
    for (const id of downloadIds) {
      const a = (latest.assets || []).find((x) => kinds[id](x.name));
      const relUrl =
        latest.html_url || `${repoUrl}/releases/tag/${latest.tag_name}`;
      $(id).href = a ? a.browser_download_url : relUrl;
      $(id).textContent = a ? labels[id] : "Voir la release";
    }
  } else {
    $("latest").textContent = `Aucune version ${name} publiée pour l'instant.`;
    for (const id of downloadIds) {
      $(id).href = repoUrl ? repoUrl + "/releases" : "#releases";
      $(id).textContent = labels[id];
    }
  }
  if (list.length) {
    $("log").replaceChildren(
      ...list.map((x) => {
        const li = document.createElement("li"),
          head = document.createElement("div"),
          h = document.createElement("a"),
          badge = document.createElement("span"),
          time = document.createElement("time"),
          p = document.createElement("pre");
        const when = x.published_at || x.created_at;
        const c = channelOf(x);
        head.className = "loghead";
        h.href = x.html_url;
        h.textContent = x.tag_name;
        badge.className = "badge " + c;
        badge.textContent = CHANNELS[c];
        if (when) {
          time.dateTime = when;
          time.textContent = dateFormat.format(new Date(when));
        }
        head.append(h, badge, time);
        p.textContent = x.body || "";
        li.append(head, p);
        return li;
      }),
    );
  } else {
    const li = document.createElement("li");
    li.className = "empty";
    if (releases.length) {
      li.append(`Aucune version ${name} publiée pour l'instant.`);
      const link = document.createElement("a");
      link.className = "empty-link";
      link.href = repoUrl ? repoUrl + "/releases" : "#releases";
      link.textContent = "Voir les releases sur GitHub";
      li.append(link);
    } else {
      li.textContent = "Les versions publiées sur GitHub apparaîtront ici.";
    }
    $("log").replaceChildren(li);
  }
}

async function loadReleases() {
  if (!REPO) return;
  const logEl = $("log");
  logEl?.setAttribute("aria-busy", "true");
  $("latest").textContent = "Chargement des versions…";
  try {
    const r = await fetch(
      `https://api.github.com/repos/${slug}/releases?per_page=100`,
    );
    if (!r.ok) throw new Error(r.status);
    releases = (await r.json())
      .filter((x) => !x.draft)
      .sort(
        (a, b) =>
          new Date(b.published_at || b.created_at) -
          new Date(a.published_at || a.created_at),
      );
    if (!releases.some((x) => channelOf(x) === channel))
      channel =
        ["stable", "beta", "nightly"].find((c) =>
          releases.some((x) => channelOf(x) === c),
        ) || "stable";
    renderChannels();
    renderChannel();
  } catch {
    $("latest").textContent = "Impossible de charger les versions publiées.";
    const li = document.createElement("li");
    li.className = "empty";
    li.append(
      "Impossible de charger l'historique. Consultez la page Releases du dépôt sur GitHub.",
    );
    const link = document.createElement("a");
    link.className = "empty-link";
    link.href = REPO.replace(/\/$/, "") + "/releases";
    link.textContent = "Ouvrir les releases sur GitHub";
    li.append(link);
    $("log").replaceChildren(li);
  } finally {
    logEl?.removeAttribute("aria-busy");
  }
}

$("channels").onclick = (e) => {
  const btn = e.target.closest("button[data-channel]");
  if (!btn) return;
  channel = btn.dataset.channel;
  renderChannels();
  renderChannel();
};

const dialog = $("download-dialog");
let dialogTrigger = null;
$("releases").addEventListener("click", (e) => {
  const link = e.target.closest(".dl a.btn");
  if (!link || !link.href.includes("/releases/download/")) return;
  $("download-fallback").href = link.href;
  dialogTrigger = link;
  dialog.showModal();
});
$("download-close").onclick = () => dialog.close();
$("download-dismiss").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  if (dialogTrigger && document.contains(dialogTrigger)) {
    dialogTrigger.focus();
  }
  dialogTrigger = null;
});

loadReleases();

let isReleases = null;
function route() {
  const rel = location.hash === "#releases";
  const changed = isReleases !== null && isReleases !== rel;
  $("home").hidden = rel;
  $("releases").hidden = !rel;
  document.title = rel
    ? "Télécharger Sisyphus | Minuteur Pomodoro open source"
    : "Minuteur Pomodoro et chronomètre open source | Sisyphus";
  if (rel) scrollTo(0, 0);
  else if (location.hash.length > 1)
    $(location.hash.slice(1))?.scrollIntoView();
  if (changed) {
    const heading = rel ? $("releases-title") : $("home-title");
    heading?.focus({ preventScroll: true });
  }
  isReleases = rel;
}
addEventListener("hashchange", route);
route();
