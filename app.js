// Mettez ici l'adresse de votre dépôt : tous les boutons GitHub l'utiliseront.
const REPO = "https://github.com/TenoxleGOAT/Sisyphus";
if (REPO) document.querySelectorAll(".gh").forEach((a) => (a.href = REPO));

const $ = (id) => document.getElementById(id);
for (let i = 0; i < 1400; i++) {
  // bordure de pixels, plus clairsemée sur la première rangée
  const b = document.createElement("b");
  b.style.animationDelay = -((i * 37) % 36) / 10 + "s";
  if (i < 60 && i % 3) b.style.visibility = "hidden";
  $("pix").append(b);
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
};
for (const id in kinds)
  $(id).href = REPO
    ? REPO.replace(/\/$/, "") + "/releases/latest"
    : "#releases";

async function loadReleases() {
  if (!REPO) return;
  try {
    const r = await fetch(
      `https://api.github.com/repos/${slug}/releases?per_page=10`,
    );
    if (!r.ok) throw new Error(r.status);
    const list = (await r.json()).filter((x) => !x.draft);
    const latest = list.find((x) => !x.prerelease);
    if (latest) {
      $("latest").textContent = `Dernière version : ${latest.tag_name}`;
      for (const id in kinds) {
        const a = latest.assets.find((x) => kinds[id](x.name));
        if (a) $(id).href = a.browser_download_url;
      }
    }
    if (list.length)
      $("log").replaceChildren(
        ...list.map((x) => {
          const li = document.createElement("li"),
            h = document.createElement("a"),
            p = document.createElement("pre");
          h.href = x.html_url;
          h.textContent = `${x.tag_name}, ${new Date(x.published_at).toLocaleDateString("fr-FR", { dateStyle: "long" })}`;
          p.textContent = x.body || "";
          li.append(h, p);
          return li;
        }),
      );
  } catch {
    $("log").firstElementChild.textContent =
      "Impossible de charger l'historique. Consultez la page Releases du dépôt sur GitHub.";
  }
}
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
