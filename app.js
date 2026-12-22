// Mettez ici l'adresse de votre dépôt : tous les boutons GitHub l'utiliseront.
const REPO = "https://github.com/Sisyphus-System/Sisyphus";
if (REPO) document.querySelectorAll(".gh").forEach((a) => (a.href = REPO));

const $ = (id) => document.getElementById(id);
const pix = $("pix");
if (pix) {
  for (let i = 0; i < 1400; i++) {
    // bordure de pixels, plus clairsemée sur la première rangée
    const b = document.createElement("b");
    b.style.animationDelay = -((i * 37) % 36) / 10 + "s";
    if (i < 60 && i % 3) b.style.visibility = "hidden";
    pix.append(b);
  }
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
      (date
        ? ` — ${new Date(date).toLocaleDateString("fr-FR", { dateStyle: "long" })}`
        : "");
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
          time.textContent = new Date(when).toLocaleDateString("fr-FR", {
            dateStyle: "long",
          });
        }
        head.append(h, badge, time);
        p.textContent = x.body || "";
        li.append(head, p);
        return li;
      }),
    );
  } else {
    const li = document.createElement("li");
    li.textContent = releases.length
      ? `Aucune version ${name} publiée pour l'instant.`
      : "Les versions publiées sur GitHub apparaîtront ici.";
    $("log").replaceChildren(li);
  }
}

async function loadReleases() {
  if (!REPO) return;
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
    li.textContent =
      "Impossible de charger l'historique. Consultez la page Releases du dépôt sur GitHub.";
    $("log").replaceChildren(li);
  }
}

$("channels").onclick = (e) => {
  const btn = e.target.closest("button[data-channel]");
  if (!btn) return;
  channel = btn.dataset.channel;
  renderChannels();
  renderChannel();
};

$("releases").addEventListener("click", (e) => {
  const link = e.target.closest(".dl a.btn");
  if (!link || !link.href.includes("/releases/download/")) return;
  $("download-fallback").href = link.href;
  $("download-dialog").showModal();
});
$("download-close").onclick = () => $("download-dialog").close();
$("download-dismiss").onclick = () => $("download-dialog").close();
$("download-dialog").onclick = (e) => {
  if (e.target === $("download-dialog")) $("download-dialog").close();
};

loadReleases();

function route() {
  const rel = location.hash === "#releases";
  $("home").hidden = rel;
  $("releases").hidden = !rel;
  if (rel) scrollTo(0, 0);
  else if (location.hash.length > 1)
    $(location.hash.slice(1))?.scrollIntoView();
}
addEventListener("hashchange", route);
route();

if ($("go")) {
const saved = window.claude?.hot?.data ?? {};
let elapsed = window.claude?.hot?.data?.elapsed ?? 0,
  laps = window.claude?.hot?.data?.laps ?? [],
  since = 0,
  ctimer = null;
const chrono = () => elapsed + (ctimer ? Date.now() - since : 0);
const two = (v) => String(v).padStart(2, "0");
const fmt = (ms) => [
  two(Math.floor(ms / 60000)),
  two(Math.floor(ms / 1000) % 60),
  two(Math.floor(ms / 10) % 100),
];
let total = saved.total ?? 1500,
  left = saved.left ?? total,
  tab = saved.tab ?? "P",
  timer = null,
  last = 0;
window.claude?.hot?.snapshot?.(() => ({
  total,
  left,
  tab,
  elapsed: chrono(),
  laps,
}));

function climb(p) {
  const x = 140 + p * 520;
  $("rock").style.transform =
    `translate(${x}px,-44px) rotate(${(x - 140) * 1.3}deg)`;
  $("walker").style.transform = `translateX(${x - 110}px)`;
}
function draw() {
  const s = Math.ceil(left);
  $("time").textContent =
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0");
  $("go").textContent = timer
    ? "Pause"
    : left < total && left > 0
      ? "Reprendre"
      : "Démarrer";
  const t = chrono(),
    [m, sec, cs] = fmt(t);
  $("chrono").innerHTML = `${m}:${sec}<small>.${cs}</small>`;
  $("cgo").textContent = ctimer ? "Pause" : t ? "Reprendre" : "Démarrer";
  $("lap").disabled = !ctimer;
  climb(tab === "P" ? 1 - left / total : (t % 60000) / 60000);
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function tick() {
  const now = Date.now();
  left = Math.max(
    0,
    left - ((now - last) / 1000) * ($("fast").checked ? 60 : 1),
  );
  last = now;
  if (!left) {
    stop();
    $("state").textContent = "Terminé. Vous êtes au sommet !";
  }
  draw();
}
$("go").onclick = () => {
  if (timer) {
    stop();
    $("state").textContent = "En pause";
  } else {
    if (!left) left = total;
    last = Date.now();
    timer = setInterval(tick, 200);
    $("state").textContent =
      total === 1500 ? "Concentration en cours" : "Profitez de la pause";
  }
  draw();
};
$("reset").onclick = () => {
  stop();
  left = total;
  $("state").textContent = "Prêt à pousser ?";
  draw();
};
$("modes").onclick = (e) => {
  const m = e.target.dataset.m;
  if (!m) return;
  [...$("modes").children].forEach((b) =>
    b.setAttribute("aria-pressed", b === e.target),
  );
  total = m * 60;
  $("reset").onclick();
};
function show(t) {
  tab = t;
  $("pomo").hidden = t !== "P";
  $("count").hidden = t !== "C";
  $("tabP").setAttribute("aria-pressed", t === "P");
  $("tabC").setAttribute("aria-pressed", t === "C");
  draw();
}
$("tabP").onclick = () => show("P");
$("tabC").onclick = () => show("C");
function drawLaps() {
  $("laps").replaceChildren(
    ...laps
      .map((t, i) => {
        const li = document.createElement("li"),
          a = document.createElement("span"),
          b = document.createElement("span"),
          c = document.createElement("span");
        const [m, s, cs] = fmt(t),
          [dm, ds, dcs] = fmt(t - (laps[i - 1] ?? 0));
        a.textContent = "Tour " + (i + 1);
        b.textContent = `+${dm}:${ds}.${dcs}`;
        c.textContent = `${m}:${s}.${cs}`;
        li.append(a, b, c);
        return li;
      })
      .reverse(),
  );
}
$("cgo").onclick = () => {
  if (ctimer) {
    elapsed = chrono();
    clearInterval(ctimer);
    ctimer = null;
    $("cstate").textContent = "En pause";
  } else {
    since = Date.now();
    ctimer = setInterval(draw, 50);
    $("cstate").textContent = "Une minute par montée";
  }
  draw();
};
$("lap").onclick = () => {
  laps.push(chrono());
  drawLaps();
};
$("creset").onclick = () => {
  clearInterval(ctimer);
  ctimer = null;
  elapsed = 0;
  laps = [];
  $("cstate").textContent = "Une minute par montée";
  drawLaps();
  draw();
};
drawLaps();
[...$("modes").children].forEach((b) =>
  b.setAttribute("aria-pressed", b.dataset.m * 60 === total),
);
show(tab);
}
