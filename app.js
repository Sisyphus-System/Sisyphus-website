// Mettez ici l'adresse de votre dépôt : tous les boutons GitHub l'utiliseront.
const REPO = "https://github.com/Sisyphus-System/Sisyphus";
if (REPO) document.querySelectorAll(".gh").forEach((a) => (a.href = REPO));

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

// Libellés dynamiques selon la langue de la page (<html lang="fr"> ou "en").
const I18N = {
  fr: {
    dateLocale: "fr-FR",
    themeOn: "Activer le mode sombre",
    themeOff: "Désactiver le mode sombre",
    menuOpen: "Ouvrir le menu",
    menuClose: "Fermer le menu",
    copy: "Copier",
    copied: "Copié !",
    copyFailed: "Copie impossible",
    copyLabelDone: "Commandes copiées",
    copyLabelFailed: "Copie impossible",
    copyLabel: "Copier les commandes",
    copyStatusDone: "Commandes copiées dans le presse-papiers.",
    copyStatusFailed:
      "La copie automatique a échoué. Sélectionnez les commandes à la main.",
    contactEmailCopied: "Adresse e-mail copiée dans le presse-papiers.",
    contactCopyFailed:
      "La copie automatique a échoué. Sélectionnez le texte à la main.",
    channelLatest: (name, tag, date) =>
      `Canal ${name} : ${tag}` + (date ? ` — ${date}` : ""),
    viewRelease: "Voir la release",
    noRelease: (name) => `Aucune version ${name} publiée pour l'instant.`,
    viewReleasesGithub: "Voir les releases sur GitHub",
    releasesWillAppear:
      "Les versions publiées sur GitHub apparaîtront ici.",
    loadingReleases: "Chargement des versions…",
    loadReleasesFailed: "Impossible de charger les versions publiées.",
    loadHistoryFailed:
      "Impossible de charger l'historique. Consultez la page Releases du dépôt sur GitHub.",
    openReleasesGithub: "Ouvrir les releases sur GitHub",
    releasesTitle: "Télécharger Sisyphus | Minuteur Pomodoro open source",
    releasesDescription:
      "Téléchargez Sisyphus pour Windows (amd64) ou Linux (AppImage) : minuteur Pomodoro et chronomètre gratuit et open source.",
  },
  en: {
    dateLocale: "en-US",
    themeOn: "Enable dark mode",
    themeOff: "Disable dark mode",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    copy: "Copy",
    copied: "Copied!",
    copyFailed: "Copy failed",
    copyLabelDone: "Commands copied",
    copyLabelFailed: "Copy failed",
    copyLabel: "Copy commands",
    copyStatusDone: "Commands copied to the clipboard.",
    copyStatusFailed:
      "Automatic copy failed. Please select the commands manually.",
    contactEmailCopied: "Email address copied to the clipboard.",
    contactCopyFailed:
      "Automatic copy failed. Please select the text manually.",
    channelLatest: (name, tag, date) =>
      `Channel ${name}: ${tag}` + (date ? ` — ${date}` : ""),
    viewRelease: "View release",
    noRelease: (name) => `No ${name} release published yet.`,
    viewReleasesGithub: "View releases on GitHub",
    releasesWillAppear: "Releases published on GitHub will appear here.",
    loadingReleases: "Loading releases…",
    loadReleasesFailed: "Could not load published releases.",
    loadHistoryFailed:
      "Could not load release history. Check the repository's Releases page on GitHub.",
    openReleasesGithub: "Open releases on GitHub",
    releasesTitle: "Download Sisyphus | Open source Pomodoro timer",
    releasesDescription:
      "Download Sisyphus for Windows (amd64) or Linux (AppImage): a free and open source Pomodoro timer and stopwatch.",
  },
};
const LANG = (document.documentElement.lang || "fr").slice(0, 2).toLowerCase();
const T = I18N[LANG] || I18N.fr;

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

// Menu mobile : bouton accessible, fermeture au clavier, au clic extérieur et au changement de taille.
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
  const mobileQuery = matchMedia("(max-width: 960px)");
  mobileQuery.addEventListener?.("change", (event) => {
    if (!event.matches) setMenu(false);
  });
}

// Copie dans le presse-papiers, avec repli pour les contextes non sécurisés
// (file://, http://).
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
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
    const ok = await copyText(text);
    clearTimeout(copyReset);
    copyLabel.textContent = ok ? T.copied : T.copyFailed;
    copyBtn.setAttribute("aria-label", ok ? T.copyLabelDone : T.copyLabelFailed);
    copyBtn.classList.toggle("done", ok);
    if (copyStatus) {
      copyStatus.textContent = ok ? T.copyStatusDone : T.copyStatusFailed;
    }
    copyReset = setTimeout(() => {
      copyLabel.textContent = T.copy;
      copyBtn.setAttribute("aria-label", T.copyLabel);
      copyBtn.classList.remove("done");
      if (copyStatus) copyStatus.textContent = "";
    }, 2500);
  };
}

// Bouton « Copier » de la section contact : adresse e-mail.
document.querySelectorAll("[data-copy-value]").forEach((btn) => {
  const label = btn.querySelector("[data-copy-label]") || btn;
  const originalLabel = label.textContent;
  const status = btn.dataset.copyStatus ? $(btn.dataset.copyStatus) : null;
  let reset = null;
  btn.addEventListener("click", async () => {
    const ok = await copyText(btn.dataset.copyValue || "");
    clearTimeout(reset);
    label.textContent = ok ? T.copied : T.copyFailed;
    btn.classList.toggle("done", ok);
    if (status) {
      status.textContent = ok
        ? T.contactEmailCopied
        : T.contactCopyFailed;
    }
    reset = setTimeout(() => {
      label.textContent = originalLabel;
      btn.classList.remove("done");
      if (status) status.textContent = "";
    }, 2500);
  });
});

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
const dateFormat = new Intl.DateTimeFormat(T.dateLocale, {
  dateStyle: "long",
});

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
    $("latest").textContent = T.channelLatest(
      name,
      latest.tag_name,
      date ? dateFormat.format(new Date(date)) : "",
    );
    for (const id of downloadIds) {
      const a = (latest.assets || []).find((x) => kinds[id](x.name));
      const relUrl =
        latest.html_url || `${repoUrl}/releases/tag/${latest.tag_name}`;
      $(id).href = a ? a.browser_download_url : relUrl;
      $(id).textContent = a ? labels[id] : T.viewRelease;
    }
  } else {
    $("latest").textContent = T.noRelease(name);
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
      li.append(T.noRelease(name));
      const link = document.createElement("a");
      link.className = "empty-link";
      link.href = repoUrl ? repoUrl + "/releases" : "#releases";
      link.textContent = T.viewReleasesGithub;
      li.append(link);
    } else {
      li.textContent = T.releasesWillAppear;
    }
    $("log").replaceChildren(li);
  }
}

async function loadReleases() {
  if (!REPO) return;
  const logEl = $("log");
  logEl?.setAttribute("aria-busy", "true");
  $("latest").textContent = T.loadingReleases;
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
    $("latest").textContent = T.loadReleasesFailed;
    const li = document.createElement("li");
    li.className = "empty";
    li.append(T.loadHistoryFailed);
    const link = document.createElement("a");
    link.className = "empty-link";
    link.href = REPO.replace(/\/$/, "") + "/releases";
    link.textContent = T.openReleasesGithub;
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

// Le titre de la page d'accueil vient du HTML (une seule source de vérité).
const homeTitle = document.title;
const releasesTitle = T.releasesTitle;
const metaDescription = document.querySelector('meta[name="description"]');
const homeDescription = metaDescription?.content;
const releasesDescription = T.releasesDescription;

let isReleases = null;
function route() {
  const rel = location.hash === "#releases";
  const changed = isReleases !== null && isReleases !== rel;
  $("home").hidden = rel;
  $("releases").hidden = !rel;
  document.title = rel ? releasesTitle : homeTitle;
  if (metaDescription && homeDescription) {
    metaDescription.content = rel ? releasesDescription : homeDescription;
  }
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
