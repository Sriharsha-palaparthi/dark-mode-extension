// Quick Dark Mode — Smart injection with dark-site detection
// Automatically skips websites that are already in dark mode.

(function () {
    const STYLE_ID = "quick-dark-mode-style";

    const DARK_MODE_CSS = `
    html {
      filter: invert(1) hue-rotate(180deg) !important;
      background-color: #fff !important;
      min-height: 100%;
    }

    img, video, picture, canvas, svg,
    [style*="background-image"],
    iframe {
      filter: invert(1) hue-rotate(180deg) !important;
    }
  `;

    // ── Colour helpers ──────────────────────────────────────────────

    function parseRGB(str) {
        if (!str || str === "transparent" || str === "rgba(0, 0, 0, 0)") return null;
        const m = str.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
        return m ? { r: +m[1], g: +m[2], b: +m[3] } : null;
    }

    function luminance(r, g, b) {
        const [rs, gs, bs] = [r, g, b].map((c) => {
            c /= 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    // ── Detection ───────────────────────────────────────────────────

    function isAlreadyDark() {
        // 1) Check <meta name="color-scheme">
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) {
            const val = meta.content.toLowerCase();
            if (val.includes("dark") && !val.includes("light")) return true;
        }

        // 2) Check common data-attributes used by popular sites
        const html = document.documentElement;
        const darkAttrs = [
            html.getAttribute("data-color-mode"),
            html.getAttribute("data-theme"),
            html.getAttribute("data-bs-theme"),
            html.getAttribute("data-dark"),
            document.body ? document.body.getAttribute("data-theme") : null,
            document.body ? document.body.getAttribute("data-bs-theme") : null,
        ];
        for (const attr of darkAttrs) {
            if (attr && attr.toLowerCase().includes("dark")) return true;
        }

        // 3) Check if html or body class contains "dark"
        const classes =
            (html.className || "") +
            " " +
            (document.body ? document.body.className || "" : "");
        if (/\bdark\b/i.test(classes)) return true;

        // 4) Check CSS color-scheme property
        const htmlCS = getComputedStyle(html).colorScheme;
        if (htmlCS && htmlCS.includes("dark") && !htmlCS.includes("light"))
            return true;

        // 5) Last resort: compute actual background luminance
        const bodyBg = document.body
            ? parseRGB(getComputedStyle(document.body).backgroundColor)
            : null;
        const htmlBg = parseRGB(getComputedStyle(html).backgroundColor);

        const bg = bodyBg || htmlBg;
        if (bg && luminance(bg.r, bg.g, bg.b) < 0.2) return true;

        return false;
    }

    // ── Style injection / removal ───────────────────────────────────

    function inject() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = DARK_MODE_CSS;
        (document.head || document.documentElement).appendChild(style);
    }

    function remove() {
        const el = document.getElementById(STYLE_ID);
        if (el) el.remove();
    }

    function applySmartDarkMode() {
        if (isAlreadyDark()) {
            remove();
        } else {
            inject();
        }
    }

    // ── Run ─────────────────────────────────────────────────────────

    applySmartDarkMode();

    // Re-check when SPAs switch themes dynamically
    let debounce;
    const observer = new MutationObserver(() => {
        clearTimeout(debounce);
        debounce = setTimeout(applySmartDarkMode, 300);
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: false,
        attributes: true,
        attributeFilter: [
            "class",
            "style",
            "data-theme",
            "data-color-mode",
            "data-bs-theme",
            "data-dark",
        ],
    });

    if (document.body) {
        observer.observe(document.body, {
            attributes: true,
            attributeFilter: [
                "class",
                "style",
                "data-theme",
                "data-bs-theme",
                "data-dark",
            ],
        });
    }
})();
