// Guides — thème clair/sombre, en-tête et menu mobile.
// Script autonome, partagé par /guide/ et /en/guide/ (même principe que
// comparatif/script.js, car app.js est conçu pour la page d'accueil).
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;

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
  const T =
    I18N[(document.documentElement.lang || "fr").slice(0, 2).toLowerCase()] ||
    I18N.fr;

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
})();
