"use strict";

(() => {
  const STORAGE_HOEHE = "cortex-konsole-einbettung-hoehe.v1";
  const STORAGE_ZUGEKLAPPT = "cortex-konsole-einbettung-zugeklappt.v1";
  const KONSOLE_URL = "http://127.0.0.1:9119/konsole-einbettung";
  const MIN_VH = 0.15;
  const MAX_VH = 0.6;
  const TASTATUR_SCHRITT = 16;
  const LEISTEN_HOEHE = 40;
  const SCHIEBER_HOEHE = 10;
  const LADE_TIMEOUT_MS = 12000;
  const AUSFALL_TEXT =
    "KI-Konsole nicht erreichbar: Dashboard auf 127.0.0.1:9119 antwortet nicht";

  const zustand = {
    hoehePx: 0,
    zugeklappt: false,
    ladeTimer: null,
    iframeGeladen: false,
  };

  let root;
  let schieber;
  let inhalt;
  let iframe;
  let ausfall;
  let umschalter;
  let aktualisiereUmschalter = () => {};

  function viewportHoehe() {
    const sichtbar = window.visualViewport?.height ?? window.innerHeight;
    return sichtbar > 0 ? sichtbar : 900;
  }

  function vorgabeAnteil() {
    return 1 / 3;
  }

  function vhZuPx(anteil) {
    return Math.round(viewportHoehe() * anteil);
  }

  function minHoehePx() {
    return Math.max(LEISTEN_HOEHE + SCHIEBER_HOEHE + 80, vhZuPx(MIN_VH));
  }

  function maxHoehePx() {
    return Math.max(minHoehePx(), vhZuPx(MAX_VH));
  }

  function vorgabeHoehePx() {
    return begrenzeHoehe(Math.round(viewportHoehe() * vorgabeAnteil()));
  }

  function begrenzeHoehe(px) {
    const min = minHoehePx();
    const max = maxHoehePx();
    const sicher = Number.isFinite(px) ? px : vorgabeHoehePx();
    return Math.min(max, Math.max(min, Math.round(sicher)));
  }

  function leseGespeicherteHoehe() {
    try {
      const rohText = window.localStorage.getItem(STORAGE_HOEHE);
      if (rohText === null || rohText === "") return vorgabeHoehePx();
      const roh = Number(rohText);
      if (!Number.isFinite(roh)) return vorgabeHoehePx();
      const chrome = LEISTEN_HOEHE + SCHIEBER_HOEHE;
      if (roh <= chrome) return vorgabeHoehePx();
      return begrenzeHoehe(roh);
    } catch {
      return vorgabeHoehePx();
    }
  }

  function speichereHoehe(px) {
    try {
      window.localStorage.setItem(STORAGE_HOEHE, String(begrenzeHoehe(px)));
    } catch {
      // Privater Modus oder Speichersperre — nur für diese Sitzung merken.
    }
  }

  function leseZugeklappt() {
    try {
      return window.localStorage.getItem(STORAGE_ZUGEKLAPPT) === "true";
    } catch {
      return false;
    }
  }

  function speichereZugeklappt(wert) {
    try {
      window.localStorage.setItem(STORAGE_ZUGEKLAPPT, wert ? "true" : "false");
    } catch {
      // optional
    }
  }

  function aufnahmeLaeuft() {
    return Boolean(
      document.querySelector("#aufnahme-button.cv-recording") ||
        document.querySelector("#auge-button.cs-recording"),
    );
  }

  function gesamtHoehePx() {
    if (zustand.zugeklappt) return LEISTEN_HOEHE;
    return zustand.hoehePx;
  }

  function chromeHoehePx() {
    if (!schieber || !root) return LEISTEN_HOEHE + SCHIEBER_HOEHE;
    if (zustand.zugeklappt) return LEISTEN_HOEHE;
    const schieberH = schieber.getBoundingClientRect().height;
    const leiste = root.querySelector(".cortex-ki-konsole-leiste");
    const leisteH = leiste ? leiste.getBoundingClientRect().height : LEISTEN_HOEHE;
    return Math.max(LEISTEN_HOEHE + SCHIEBER_HOEHE, Math.round(schieberH + leisteH));
  }

  function aktualisiereLayout() {
    const gesamt = gesamtHoehePx();
    const chrome = chromeHoehePx();
    const inhaltH = Math.max(0, gesamt - chrome);
    root.style.height = `${gesamt}px`;
    root.style.setProperty("--cortex-ki-konsole-hoehe", `${gesamt}px`);
    root.style.setProperty("--cortex-ki-konsole-inhalt-hoehe", `${inhaltH}px`);
    if (inhalt) {
      inhalt.style.minHeight = `${inhaltH}px`;
    }
    root.classList.toggle("cortex-ki-konsole--zugeklappt", zustand.zugeklappt);
    schieber.hidden = zustand.zugeklappt;
    inhalt.hidden = zustand.zugeklappt;
    document.body.style.setProperty("--cortex-ki-konsole-reserve", `${gesamt}px`);
    document.body.classList.add("cortex-ki-konsole-eingebettet");
  }

  function setzeHoehe(px, speichern = true) {
    zustand.hoehePx = begrenzeHoehe(px);
    if (speichern) speichereHoehe(zustand.hoehePx);
    aktualisiereLayout();
  }

  function setzeZugeklappt(zugeklappt) {
    zustand.zugeklappt = zugeklappt;
    speichereZugeklappt(zugeklappt);
    aktualisiereLayout();
    aktualisiereUmschalter();
    if (!zugeklappt) starteKonsoleLaden();
  }

  function zeigeAusfall() {
    zustand.iframeGeladen = false;
    if (ausfall) ausfall.hidden = false;
    if (iframe) iframe.hidden = true;
  }

  function versteckeAusfall() {
    if (ausfall) ausfall.hidden = true;
    if (iframe) iframe.hidden = false;
  }

  function loescheLadeTimer() {
    if (zustand.ladeTimer !== null) {
      window.clearTimeout(zustand.ladeTimer);
      zustand.ladeTimer = null;
    }
  }

  function starteKonsoleLaden() {
    if (!iframe || zustand.zugeklappt) return;
    loescheLadeTimer();
    zustand.iframeGeladen = false;
    versteckeAusfall();
    iframe.removeAttribute("hidden");
    zustand.ladeTimer = window.setTimeout(() => {
      zustand.ladeTimer = null;
      if (!zustand.iframeGeladen) zeigeAusfall();
    }, LADE_TIMEOUT_MS);
    iframe.src = KONSOLE_URL;
  }

  async function pruefeKonsoleErreichbar() {
    try {
      const antwort = await fetch(KONSOLE_URL, { method: "GET", cache: "no-store" });
      return antwort.ok;
    } catch {
      return false;
    }
  }

  async function beiIframeLoad() {
    if (zustand.ladeTimer === null) return;
    const erreichbar = await pruefeKonsoleErreichbar();
    if (!erreichbar) return;
    zustand.iframeGeladen = true;
    loescheLadeTimer();
    versteckeAusfall();
  }

  function beginneZiehen(event) {
    if (event.button !== 0 || zustand.zugeklappt || aufnahmeLaeuft()) return;
    event.preventDefault();
    const startY = event.clientY;
    const startHoehe = zustand.hoehePx;
    const cursorVorher = document.body.style.cursor;
    const auswahlVorher = document.body.style.userSelect;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";

    const bewegen = (moveEvent) => {
      setzeHoehe(startHoehe + startY - moveEvent.clientY);
    };
    const stoppen = () => {
      window.removeEventListener("pointermove", bewegen);
      window.removeEventListener("pointerup", stoppen);
      window.removeEventListener("pointercancel", stoppen);
      document.body.style.cursor = cursorVorher;
      document.body.style.userSelect = auswahlVorher;
    };
    window.addEventListener("pointermove", bewegen);
    window.addEventListener("pointerup", stoppen, { once: true });
    window.addEventListener("pointercancel", stoppen, { once: true });
  }

  function beiSchieberTastatur(event) {
    if (aufnahmeLaeuft()) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setzeHoehe(zustand.hoehePx + TASTATUR_SCHRITT);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setzeHoehe(zustand.hoehePx - TASTATUR_SCHRITT);
    }
  }

  function beiSchieberDoppelklick() {
    if (aufnahmeLaeuft()) return;
    setzeHoehe(vorgabeHoehePx());
  }

  function baueShell() {
    root = document.createElement("section");
    root.className = "cortex-ki-konsole";
    root.setAttribute("aria-label", "KI-Konsole");

    schieber = document.createElement("div");
    schieber.className = "cortex-ki-konsole-schieber";
    schieber.setAttribute("role", "separator");
    schieber.setAttribute("aria-orientation", "horizontal");
    schieber.setAttribute(
      "aria-label",
      "Höhe der KI-Konsole ändern. Pfeiltasten oben und unten in 16-Pixel-Schritten, Doppelklick setzt die Vorgabe zurück.",
    );
    schieber.tabIndex = 0;
    schieber.addEventListener("pointerdown", beginneZiehen);
    schieber.addEventListener("keydown", beiSchieberTastatur);
    schieber.addEventListener("dblclick", beiSchieberDoppelklick);

    const leiste = document.createElement("header");
    leiste.className = "cortex-ki-konsole-leiste";

    const titel = document.createElement("span");
    titel.textContent = "KI-Konsole";

    umschalter = document.createElement("button");
    umschalter.type = "button";
    umschalter.className = "cortex-ki-konsole-knopf";

    aktualisiereUmschalter = () => {
      umschalter.textContent = zustand.zugeklappt ? "KI-Konsole einblenden" : "KI-Konsole ausblenden";
      umschalter.setAttribute(
        "aria-label",
        zustand.zugeklappt ? "KI-Konsole einblenden" : "KI-Konsole ausblenden",
      );
    };
    umschalter.addEventListener("click", () => {
      setzeZugeklappt(!zustand.zugeklappt);
    });

    leiste.append(titel, umschalter);

    inhalt = document.createElement("div");
    inhalt.className = "cortex-ki-konsole-inhalt";

    iframe = document.createElement("iframe");
    iframe.title = "KI-Konsole";
    iframe.addEventListener("load", beiIframeLoad);

    ausfall = document.createElement("div");
    ausfall.className = "cortex-ki-konsole-ausfall";
    ausfall.hidden = true;
    ausfall.textContent = AUSFALL_TEXT;

    inhalt.append(iframe, ausfall);
    root.append(schieber, leiste, inhalt);
    document.body.append(root);

    aktualisiereUmschalter();
    window.requestAnimationFrame(() => {
      aktualisiereLayout();
    });
  }

  function beiViewportAenderung() {
    setzeHoehe(zustand.hoehePx, false);
  }

  function initialisiere() {
    if (document.querySelector(".cortex-ki-konsole")) return;
    zustand.hoehePx = leseGespeicherteHoehe();
    zustand.zugeklappt = leseZugeklappt();
    baueShell();
    aktualisiereLayout();
    if (!zustand.zugeklappt) starteKonsoleLaden();
    window.addEventListener("resize", beiViewportAenderung);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", beiViewportAenderung);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialisiere);
  } else {
    initialisiere();
  }
})();
