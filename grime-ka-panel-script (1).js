/*
 * grime-ka-panel-script.js
 * Clean, self-contained frontend controller for Grime Ka Panel (v6 UI simulation).
 * Note: GitHub Pages is static hosting; this script only manages UI state,
 * mock session IDs for testing, target/hater placeholder replacement, and local logs.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const state = {
    running: false,
    timer: null,
    dispatched: 0,
    revivals: 0,
    sessions: [],
  };

  function generateMockSessionId() {
    const uid = String(Math.floor(1000000000 + Math.random() * 9000000000));
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
    let token = "";
    for (let i = 0; i < 36; i += 1) {
      token += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return `${uid}%3A${token}%3A0%3AMOCK`;
  }

  function formatMessage(rawText, targetValue) {
    const target = (targetValue || "").trim() || "target";
    const text = (rawText || "").trim();
    if (!text) return `Hello ${target}`;
    return text.replace(/\bhater\b|\{hater\}|\{target\}/gi, target);
  }

  function parseProxies(rawProxyText) {
    return (rawProxyText || "")
      .split(/[,\n]+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }

  function appendLog(message) {
    const logBox = $("log-box");
    if (!logBox) return;
    const item = document.createElement("div");
    item.className = "log-item";
    const stamp = new Date().toLocaleTimeString();
    item.textContent = `[${stamp}] ${message}`;
    logBox.prepend(item);
  }

  function renderSessions() {
    const list = $("sessions-list");
    const accountsEl = $("stat-accounts");
    if (accountsEl) accountsEl.textContent = String(state.sessions.length);
    if (!list) return;

    list.innerHTML = "";
    state.sessions.forEach((sess, idx) => {
      const row = document.createElement("div");
      row.className = "session-item";
      row.textContent = `${idx + 1}. ${sess}`;
      list.appendChild(row);
    });
  }

  function syncStats() {
    const dispatchedEl = $("stat-dispatched");
    const revivalsEl = $("stat-revivals");
    const socketsEl = $("stat-sockets");
    const socketsInput = $("sockets-input");

    if (dispatchedEl) dispatchedEl.textContent = String(state.dispatched);
    if (revivalsEl) revivalsEl.textContent = String(state.revivals);
    if (socketsEl && socketsInput) {
      const sockets = Math.max(1, Number(socketsInput.value || 10));
      socketsEl.textContent = String(sockets);
    }
  }

  function setStatus(label, color) {
    const statusEl = $("engine-status");
    if (!statusEl) return;
    statusEl.textContent = label;
    statusEl.style.color = color;
  }

  function ensureMockButton() {
    const sessionInput = $("session-input");
    const addBtn = $("add-session-btn");
    if (!sessionInput || !addBtn || $("gen-mock-session-btn")) return;

    const btn = document.createElement("button");
    btn.id = "gen-mock-session-btn";
    btn.type = "button";
    btn.textContent = "Mock ID";
    btn.style.background = "#334155";
    btn.style.color = "#f8fafc";
    addBtn.insertAdjacentElement("afterend", btn);

    btn.addEventListener("click", () => {
      sessionInput.value = generateMockSessionId();
      appendLog("Generated mock session ID (UI test only, not a real auth cookie).");
    });
  }

  function startEngine() {
    if (state.running) return;

    const gcLink = ($("gc-link-input")?.value || "").trim() || "NO-GC-LINK";
    const target = ($("target-input")?.value || "").trim() || "target";
    const rawMsg = $("message-input")?.value || "";
    const proxies = parseProxies($("proxy-pool")?.value || "");
    const delaySec = Math.max(1, Number($("delay-input")?.value || 2));

    state.running = true;
    syncStats();
    setStatus("RUNNING", "#22c55e");

    const startBtn = $("start-btn");
    const stopBtn = $("stop-btn");
    if (startBtn) startBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = false;

    const runTick = () => {
      state.dispatched += 1;
      if (state.dispatched % 15 === 0) {
        state.revivals += 1;
      }
      syncStats();

      const activeSession =
        state.sessions.length > 0
          ? state.sessions[(state.dispatched - 1) % state.sessions.length]
          : "NO-SESSION";
      const activeProxy =
        proxies.length > 0
          ? proxies[(state.dispatched - 1) % proxies.length]
          : "DIRECT";
      const formattedMsg = formatMessage(rawMsg, target);

      appendLog(
        `GC=${gcLink} | Target=${target} | Session=${activeSession.slice(0, 18)}... | Proxy=${activeProxy} | MSG="${formattedMsg}"`
      );
    };

    runTick();
    state.timer = window.setInterval(runTick, delaySec * 1000);
  }

  function stopEngine() {
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = null;
    }
    state.running = false;
    setStatus("STOPPED", "#ef4444");

    const startBtn = $("start-btn");
    const stopBtn = $("stop-btn");
    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;
  }

  function bindEvents() {
    ensureMockButton();

    const addSessionBtn = $("add-session-btn");
    const sessionInput = $("session-input");
    if (addSessionBtn && sessionInput) {
      addSessionBtn.addEventListener("click", () => {
        const value = sessionInput.value.trim();
        if (!value) return;
        state.sessions.push(value);
        sessionInput.value = "";
        renderSessions();
        appendLog(`Session added (total: ${state.sessions.length}).`);
      });
    }

    $("start-btn")?.addEventListener("click", startEngine);
    $("stop-btn")?.addEventListener("click", stopEngine);
    $("sockets-input")?.addEventListener("change", syncStats);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEvents);
  } else {
    bindEvents();
  }
})();
