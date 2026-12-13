(function attachAppModule(global) {
  "use strict";

  const MucGame = (global.MucGame = global.MucGame || {});
  const { Sound, Storage, Import, Sprites } = MucGame;

  const SPEED_CONFIG = {
    fast: { buildupMs: 900, panicDelay: 950, chaseBeats: 4, chaseInterval: 580, catchDelay: 950 },
    normal: { buildupMs: 1250, panicDelay: 1300, chaseBeats: 6, chaseInterval: 700, catchDelay: 1200 },
    suspense: { buildupMs: 1650, panicDelay: 1550, chaseBeats: 8, chaseInterval: 780, catchDelay: 1300 },
  };

  const SPEED_LABELS = {
    fast: "⚡ Tốc độ: Nhanh",
    normal: "🐢 Tốc độ: Vừa",
    suspense: "🔥 Tốc độ: Hồi hộp",
  };

  let state = Storage.loadState();
  let isRunning = false;
  let lastCaughtStudentId = null;
  let lastPrankKind = null;
  let recessIntervalId = null;
  let recessPropRafId = null;
  let accidentRafId = null;
  let chaseRafId = null;
  let activeYardMeta = null;

  const dom = {
    app: document.getElementById("app"),
    arena: document.getElementById("students-arena"),
    yardProps: document.getElementById("yard-props"),
    dogZone: document.querySelector(".dog-zone"),
    dogCharacter: document.getElementById("dog-character"),
    dogBubble: document.getElementById("dog-bubble"),
    prankBurst: document.getElementById("prank-burst"),
    rubberChicken: document.getElementById("rubber-chicken"),
    gameTitle: document.getElementById("game-title"),
    subtitle: document.getElementById("status-subtitle"),
    selectActiveClass: document.getElementById("select-active-class"),
    statRoster: document.getElementById("stat-roster"),
    statRemaining: document.getElementById("stat-remaining"),
    btnStart: document.getElementById("btn-start"),
    btnStartText: document.getElementById("btn-start-text"),
    btnSpeed: document.getElementById("btn-toggle-speed"),
    btnNoRepeat: document.getElementById("btn-toggle-norepeat"),
    btnQuestion: document.getElementById("btn-toggle-question"),
    btnSound: document.getElementById("btn-toggle-sound"),
    btnResetRound: document.getElementById("btn-reset-round"),
    btnFullscreen: document.getElementById("btn-fullscreen"),
    btnSettings: document.getElementById("btn-settings"),
    confettiCanvas: document.getElementById("confetti-canvas"),

    // Result Modal
    resultModal: document.getElementById("result-modal"),
    resultAvatarPreview: document.getElementById("result-avatar-preview"),
    resultStudentName: document.getElementById("result-student-name"),
    resultChallengeBox: document.getElementById("result-challenge-box"),
    resultQuestionText: document.getElementById("result-question-text"),
    btnRerollQuestion: document.getElementById("btn-reroll-question"),
    btnResultAbsent: document.getElementById("btn-result-absent"),
    btnResultKeep: document.getElementById("btn-result-keep"),
    btnResultNext: document.getElementById("btn-result-next"),

    // Settings Modal
    settingsModal: document.getElementById("settings-modal"),
    btnCloseSettings: document.getElementById("btn-close-settings"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    settingsSelectClass: document.getElementById("settings-select-class"),
    inputClassName: document.getElementById("input-class-name"),
    btnRenameClass: document.getElementById("btn-rename-class"),
    btnAddClass: document.getElementById("btn-add-class"),
    studentsDropzone: document.getElementById("students-dropzone"),
    inputStudentsFile: document.getElementById("input-students-file"),
    btnUploadStudents: document.getElementById("btn-upload-students"),
    btnDownloadSampleCsv: document.getElementById("btn-download-sample-csv"),
    importStudentsStatus: document.getElementById("import-students-status"),
    bulkStudentsInput: document.getElementById("bulk-students-input"),
    btnReplaceStudents: document.getElementById("btn-replace-students"),
    btnAppendStudents: document.getElementById("btn-append-students"),
    btnSampleStudents: document.getElementById("btn-sample-students"),
    attendanceList: document.getElementById("attendance-list"),
    btnCheckAll: document.getElementById("btn-check-all"),
    btnUncheckAll: document.getElementById("btn-uncheck-all"),
    questionsDropzone: document.getElementById("questions-dropzone"),
    inputQuestionsFile: document.getElementById("input-questions-file"),
    btnUploadQuestions: document.getElementById("btn-upload-questions"),
    importQuestionsStatus: document.getElementById("import-questions-status"),
    bulkQuestionsInput: document.getElementById("bulk-questions-input"),
    btnSaveQuestions: document.getElementById("btn-save-questions"),
    btnSampleQuestions: document.getElementById("btn-sample-questions"),
    selectSpeed: document.getElementById("select-speed"),
    historyList: document.getElementById("history-list"),
    btnClearHistory: document.getElementById("btn-clear-history"),
  };

  function persist() {
    Storage.saveState(state);
  }

  function getPresentStudents() {
    return state.students.filter((s) => s.present);
  }

  function getEligibleStudents() {
    const present = getPresentStudents();
    if (!state.settings.noRepeat) return present;
    return present.filter((s) => !s.picked);
  }

  /**
   * Computes authentic schoolyard activity positions (Soccer, Badminton, Đá cầu, Jump Rope, Ô Ăn Quan, Hopscotch)
   * scaling team sizes dynamically for 1 to 50+ students while keeping all props & Mực clear.
   */
  function computeYardLayout(count, width, height) {
    if (count === 0) {
      return {
        positions: [],
        meta: {
          soccerIdxs: [], badmintonIdxs: [], dacauIdxs: [],
          ropeTurnerIdxs: [], ropeJumperIdxs: [], oanquanIdxs: [],
          hopscotchCenter: null, oanquanCenter: null, ropeSpan: null,
        },
      };
    }

    const slots = [];
    const soccerIdxs = [];
    const badmintonIdxs = [];
    const dacauIdxs = [];
    const ropeTurnerIdxs = [];
    const ropeJumperIdxs = [];
    const oanquanIdxs = [];

    function addSlot(xFrac, yFrac, facingLeft, activity) {
      if (slots.length >= count) return -1;
      const idx = slots.length;
      slots.push({ x: width * xFrac, y: height * yFrac, facingLeft, activity });
      return idx;
    }

    // 1. Soccer group (left-bottom yard) — scales from 2 up to 6 players around pitch!
    const soccerTeamSpots = count >= 24
      ? [
          [0.09, 0.72, false],
          [0.31, 0.72, true],
          [0.08, 0.84, false],
          [0.32, 0.84, true],
          [0.16, 0.89, false],
          [0.24, 0.89, true],
        ]
      : count >= 14
        ? [
            [0.10, 0.73, false],
            [0.30, 0.74, true],
            [0.14, 0.86, false],
            [0.26, 0.86, true],
          ]
        : count >= 2
          ? [
              [0.11, 0.74, false],
              [0.28, 0.77, true],
            ]
          : [[0.22, 0.70, false]];

    soccerTeamSpots.forEach(([xf, yf, fl]) => {
      const idx = addSlot(xf, yf, fl, "soccer");
      if (idx !== -1) soccerIdxs.push(idx);
    });

    // 2. Badminton doubles (left-top yard) — 2v2 players with rackets!
    if (count - slots.length >= 2) {
      const bSpots = count >= 18
        ? [
            [0.11, 0.43, false],
            [0.29, 0.43, true],
            [0.10, 0.52, false],
            [0.30, 0.52, true],
          ]
        : [
            [0.12, 0.48, false],
            [0.31, 0.49, true],
          ];
      bSpots.forEach(([xf, yf, fl]) => {
        const idx = addSlot(xf, yf, fl, "badminton");
        if (idx !== -1) badmintonIdxs.push(idx);
      });
    }

    // 3. Jump rope group (right-bottom yard) — 2 turners + 1..3 simultaneous jumpers!
    if (count - slots.length >= 3) {
      const tL = addSlot(0.67, 0.76, false, "jumprope-turner");
      const jumperSpots = count >= 30
        ? [
            [0.745, 0.75, false],
            [0.80, 0.75, false],
            [0.855, 0.75, true],
          ]
        : count >= 18
          ? [
              [0.755, 0.75, false],
              [0.845, 0.75, true],
            ]
          : [[0.79, 0.75, false]];
      jumperSpots.forEach(([xf, yf, fl]) => {
        const jIdx = addSlot(xf, yf, fl, "jumprope-jumper");
        if (jIdx !== -1) ropeJumperIdxs.push(jIdx);
      });
      const tR = addSlot(0.93, 0.76, true, "jumprope-turner");
      if (tL !== -1) ropeTurnerIdxs.push(tL);
      if (tR !== -1) ropeTurnerIdxs.push(tR);
    }

    // 4. Đá cầu circle (right-top yard) — scales up to 6 players in a circle!
    if (count - slots.length >= 2) {
      const dcSpots = count >= 24
        ? [
            [0.70, 0.42, false],
            [0.90, 0.42, true],
            [0.67, 0.50, false],
            [0.93, 0.50, true],
            [0.74, 0.55, false],
            [0.86, 0.55, true],
          ]
        : count >= 14
          ? [
              [0.69, 0.44, false],
              [0.90, 0.44, true],
              [0.73, 0.53, false],
              [0.86, 0.53, true],
            ]
          : [
              [0.69, 0.48, false],
              [0.87, 0.49, true],
            ];
      dcSpots.forEach(([xf, yf, fl]) => {
        const idx = addSlot(xf, yf, fl, "dacau");
        if (idx !== -1) dacauIdxs.push(idx);
      });
    }

    // 5. Ô ăn quan group (upper-center yard — strictly OUTSIDE the chalk board!)
    let oanquanCenter = null;
    if (count - slots.length >= 2) {
      oanquanCenter = { x: width * 0.50, y: height * 0.49 };
      const oaqSpots = [
        [0.40, 0.48, false],
        [0.60, 0.48, true],
        [0.47, 0.40, false],
        [0.54, 0.40, true],
        [0.44, 0.57, false],
        [0.56, 0.57, true],
      ];
      const oaqQuota = count >= 26 ? 6 : count >= 16 ? 4 : Math.min(3, count - slots.length);
      for (let i = 0; i < oaqQuota && slots.length < count; i += 1) {
        const [xf, yf, fl] = oaqSpots[i];
        const idx = addSlot(xf, yf, fl, "oanquan");
        if (idx !== -1) oanquanIdxs.push(idx);
      }
    }

    // 6. Hopscotch ("Nhảy lò cò") in the left-mid lane when class >= 18
    let hopscotchCenter = null;
    if (count - slots.length >= 2) {
      hopscotchCenter = { x: width * 0.20, y: height * 0.61 };
      addSlot(0.20, 0.59, false, "hopscotch-jumper");
      addSlot(0.11, 0.61, false, "cheering");
      addSlot(0.29, 0.61, true, "cheering");
      if (count >= 34) {
        addSlot(0.06, 0.62, false, "cheering");
        addSlot(0.34, 0.62, true, "cheering");
      }
    }

    // 7. Organized Cheering Squads watching Jump Rope, Badminton, Đá cầu & Soccer (zero overlap!)
    if (slots.length < count) {
      const cheerSpots = [
        [0.73, 0.87, false],
        [0.80, 0.88, false],
        [0.87, 0.87, true],
        [0.71, 0.64, false],
        [0.80, 0.64, false],
        [0.89, 0.64, true],
        [0.65, 0.63, false],
        [0.95, 0.63, true],
        [0.05, 0.48, false],
        [0.35, 0.50, true],
        [0.37, 0.90, true],
        [0.64, 0.89, false],
        [0.04, 0.78, false],
        [0.96, 0.87, true],
        [0.37, 0.39, false],
        [0.63, 0.39, true],
      ];
      for (let i = 0; i < cheerSpots.length && slots.length < count; i += 1) {
        const [xf, yf, fl] = cheerSpots[i];
        addSlot(xf, yf, fl, "cheering");
      }
    }

    // 8. Safe collision-free fallback strictly outside all prop boxes & Mực (only if > ~52 students)
    if (slots.length < count) {
      const propBoxes = [
        { x0: 0.35, x1: 0.65, y0: 0.58, y1: 0.98 }, // Mực
        { x0: 0.42, x1: 0.58, y0: 0.43, y1: 0.54 }, // Ô ăn quan board
        { x0: 0.16, x1: 0.24, y0: 0.43, y1: 0.53 }, // Badminton net
        { x0: 0.70, x1: 0.90, y0: 0.70, y1: 0.80 }, // Jump rope span
        { x0: 0.14, x1: 0.26, y0: 0.73, y1: 0.82 }, // Soccer pitch center
      ];
      const rows = [0.39, 0.49, 0.59, 0.69, 0.79, 0.89];
      const cols = 14;
      for (let r = 0; r < rows.length && slots.length < count; r += 1) {
        for (let c = 0; c < cols && slots.length < count; c += 1) {
          const xf = 0.05 + (c / (cols - 1)) * 0.90;
          const yf = rows[r];
          const hitsProp = propBoxes.some((b) => xf >= b.x0 && xf <= b.x1 && yf >= b.y0 && yf <= b.y1);
          const tooClose = slots.some((s) => Math.hypot(s.x - width * xf, s.y - height * yf) < 42);
          if (!hitsProp && !tooClose) {
            addSlot(xf, yf, (c + r) % 2 === 1, "cheering");
          }
        }
      }
    }

    const ropeSpan = ropeTurnerIdxs.length === 2
      ? {
        x: (slots[ropeTurnerIdxs[0]].x + slots[ropeTurnerIdxs[1]].x) * 0.5,
        y: slots[ropeTurnerIdxs[0]].y + 8,
        w: Math.max(90, Math.abs(slots[ropeTurnerIdxs[1]].x - slots[ropeTurnerIdxs[0]].x) * 0.88),
      }
      : null;

    return {
      positions: slots,
      meta: {
        soccerIdxs, badmintonIdxs, dacauIdxs,
        ropeTurnerIdxs, ropeJumperIdxs, oanquanIdxs,
        hopscotchCenter, oanquanCenter, ropeSpan,
      },
    };
  }

  function updateChibiScale(count) {
    let size = 92;
    let font = "0.76rem";
    if (count > 38) {
      size = 56;
      font = "0.58rem";
    } else if (count > 25) {
      size = 66;
      font = "0.66rem";
    } else if (count > 14) {
      size = 80;
      font = "0.72rem";
    } else if (count <= 8) {
      size = 108;
      font = "0.84rem";
    }
    dom.arena.style.setProperty("--chibi-size", `${size}px`);
    dom.arena.style.setProperty("--pill-font", font);
  }

  function setDogState(mode, bubbleText, titleText, subtitleText) {
    dom.app.classList.remove("state-sleeping", "state-stirring", "state-awake", "state-chasing", "state-caught-right");
    dom.app.classList.add(`state-${mode}`);
    dom.dogBubble.textContent = bubbleText;
    if (titleText) dom.gameTitle.textContent = titleText;
    if (subtitleText) dom.subtitle.textContent = subtitleText;
  }

  function stopRecessPropLoop() {
    if (recessPropRafId !== null) {
      global.cancelAnimationFrame(recessPropRafId);
      recessPropRafId = null;
    }
  }

  function animateYardProjectiles(elapsedSec, meta, options = {}) {
    const ballEl = dom.yardProps ? dom.yardProps.querySelector(".prop-soccer-ball") : null;
    if (!options.skipSoccer && ballEl && meta.soccerActors.length >= 2) {
      const players = meta.soccerActors;
      const segDuration = 0.88;
      const segIndex = Math.floor(elapsedSec / segDuration);
      const frac = (elapsedSec % segDuration) / segDuration;
      const easeFrac = frac < 0.5 ? 2 * frac * frac : 1 - Math.pow(-2 * frac + 2, 2) / 2;
      const fromActor = players[segIndex % players.length];
      const toActor = players[(segIndex + 1) % players.length];
      const fx = parseFloat(fromActor.style.left) || 0;
      const fy = (parseFloat(fromActor.style.top) || 0) + 26;
      const tx = parseFloat(toActor.style.left) || 0;
      const ty = (parseFloat(toActor.style.top) || 0) + 26;
      const bx = fx + (tx - fx) * easeFrac;
      const by = fy + (ty - fy) * easeFrac - Math.sin(frac * Math.PI) * 16;
      ballEl.style.left = `${bx.toFixed(1)}px`;
      ballEl.style.top = `${by.toFixed(1)}px`;
      ballEl.style.transform = `translate(-50%, -50%) rotate(${((elapsedSec * 300) % 360).toFixed(0)}deg)`;
    }

    const birdieEl = dom.yardProps ? dom.yardProps.querySelector(".prop-badminton-birdie") : null;
    if (!options.skipBadminton && birdieEl && meta.badmintonActors.length >= 2) {
      const p0 = meta.badmintonActors[0];
      const p1 = meta.badmintonActors[1];
      const segDur = 0.76;
      const seg = Math.floor(elapsedSec / segDur);
      const f = (elapsedSec % segDur) / segDur;
      const goingRight = seg % 2 === 0;
      const fromA = goingRight ? p0 : p1;
      const toA = goingRight ? p1 : p0;
      const ax = (parseFloat(fromA.style.left) || 0) + (goingRight ? 22 : -22);
      const ay = (parseFloat(fromA.style.top) || 0) - 18;
      const bx = (parseFloat(toA.style.left) || 0) + (goingRight ? -22 : 22);
      const by = (parseFloat(toA.style.top) || 0) - 18;
      const cx = ax + (bx - ax) * f;
      const cy = ay + (by - ay) * f - Math.sin(f * Math.PI) * 58;
      const tilt = goingRight ? 35 + f * 30 : -35 - f * 30;
      birdieEl.style.left = `${cx.toFixed(1)}px`;
      birdieEl.style.top = `${cy.toFixed(1)}px`;
      birdieEl.style.transform = `translate(-50%, -50%) rotate(${tilt.toFixed(0)}deg)`;
    }

    const dacauEl = dom.yardProps ? dom.yardProps.querySelector(".prop-dacau") : null;
    if (!options.skipDacau && dacauEl && meta.dacauActors.length >= 2) {
      const players = meta.dacauActors;
      const segDur = 0.72;
      const seg = Math.floor(elapsedSec / segDur);
      const f = (elapsedSec % segDur) / segDur;
      const fromA = players[seg % players.length];
      const toA = players[(seg + 1) % players.length];
      const ax = parseFloat(fromA.style.left) || 0;
      const ay = (parseFloat(fromA.style.top) || 0) + 18;
      const bx = parseFloat(toA.style.left) || 0;
      const by = (parseFloat(toA.style.top) || 0) + 18;
      const cx = ax + (bx - ax) * f;
      const cy = ay + (by - ay) * f - Math.sin(f * Math.PI) * 56;
      dacauEl.style.left = `${cx.toFixed(1)}px`;
      dacauEl.style.top = `${cy.toFixed(1)}px`;
      dacauEl.style.transform = `translate(-50%, -50%) rotate(${(Math.sin(elapsedSec * 7) * 26).toFixed(0)}deg)`;
    }
  }

  function startRecessPropLoop() {
    stopRecessPropLoop();
    if (!activeYardMeta) return;

    let startT = null;
    function tickProps(ts) {
      if (isRunning) {
        recessPropRafId = null;
        return;
      }
      if (startT === null) startT = ts;
      animateYardProjectiles((ts - startT) / 1000, activeYardMeta);
      recessPropRafId = global.requestAnimationFrame(tickProps);
    }

    recessPropRafId = global.requestAnimationFrame(tickProps);
  }

  function renderYardProps(meta) {
    if (!dom.yardProps) return;
    dom.yardProps.innerHTML = "";

    if (meta.oanquanCenter) {
      const board = document.createElement("div");
      board.className = "prop-o-an-quan";
      board.style.left = `${meta.oanquanCenter.x.toFixed(0)}px`;
      board.style.top = `${(meta.oanquanCenter.y + 20).toFixed(0)}px`;
      board.innerHTML = `
        <svg width="152" height="62" viewBox="0 0 152 62" xmlns="http://www.w3.org/2000/svg">
          <path d="M 30 9 A 22 22 0 0 0 30 53 L 122 53 A 22 22 0 0 0 122 9 Z"
            fill="rgba(30,41,59,0.16)" stroke="#ffffff" stroke-width="3"/>
          <path d="M 30 9 A 22 22 0 0 0 30 53 L 122 53 A 22 22 0 0 0 122 9 Z"
            fill="none" stroke="#334155" stroke-width="1.2" stroke-dasharray="6 4"/>
          <line x1="30" y1="9" x2="30" y2="53" stroke="#ffffff" stroke-width="2.4"/>
          <line x1="122" y1="9" x2="122" y2="53" stroke="#ffffff" stroke-width="2.4"/>
          <line x1="30" y1="31" x2="122" y2="31" stroke="#ffffff" stroke-width="2.2"/>
          <line x1="48" y1="9" x2="48" y2="53" stroke="#ffffff" stroke-width="2"/>
          <line x1="67" y1="9" x2="67" y2="53" stroke="#ffffff" stroke-width="2"/>
          <line x1="85" y1="9" x2="85" y2="53" stroke="#ffffff" stroke-width="2"/>
          <line x1="104" y1="9" x2="104" y2="53" stroke="#ffffff" stroke-width="2"/>
          <circle cx="18" cy="31" r="6" fill="#fbbf24" stroke="#1e293b" stroke-width="1.8"/>
          <circle cx="134" cy="31" r="6" fill="#ef4444" stroke="#1e293b" stroke-width="1.8"/>
          <circle cx="39" cy="20" r="3" fill="#fde047" stroke="#1e293b" stroke-width="1"/>
          <circle cx="57" cy="20" r="3" fill="#60a5fa" stroke="#1e293b" stroke-width="1"/>
          <circle cx="76" cy="20" r="3" fill="#4ade80" stroke="#1e293b" stroke-width="1"/>
          <circle cx="95" cy="42" r="3" fill="#fb7185" stroke="#1e293b" stroke-width="1"/>
          <circle cx="113" cy="42" r="3" fill="#fde047" stroke="#1e293b" stroke-width="1"/>
          <circle cx="57" cy="42" r="3" fill="#c084fc" stroke="#1e293b" stroke-width="1"/>
        </svg>`;
      dom.yardProps.appendChild(board);
    }

    if (meta.ropeSpan) {
      const rope = document.createElement("div");
      rope.className = "prop-jump-rope";
      const rw = Math.round(meta.ropeSpan.w);
      rope.style.left = `${meta.ropeSpan.x.toFixed(0)}px`;
      rope.style.top = `${meta.ropeSpan.y.toFixed(0)}px`;
      rope.innerHTML = `
        <svg width="${rw}" height="78" viewBox="0 0 ${rw} 78" xmlns="http://www.w3.org/2000/svg" overflow="visible">
          <path d="M 4 8 Q ${Math.round(rw * 0.5)} 74 ${rw - 4} 8"
            fill="none" stroke="#1e293b" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M 4 8 Q ${Math.round(rw * 0.5)} 74 ${rw - 4} 8"
            fill="none" stroke="#fb923c" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M 4 8 Q ${Math.round(rw * 0.5)} 74 ${rw - 4} 8"
            fill="none" stroke="#fef08a" stroke-width="1.6" stroke-dasharray="7 7" stroke-linecap="round"/>
        </svg>`;
      dom.yardProps.appendChild(rope);
    }

    if (meta.soccerActors && meta.soccerActors.length >= 2) {
      const s0 = meta.soccerActors[0];
      const s1 = meta.soccerActors[1];
      const midX = ((parseFloat(s0.style.left) || 0) + (parseFloat(s1.style.left) || 0)) * 0.5;
      const midY = ((parseFloat(s0.style.top) || 0) + (parseFloat(s1.style.top) || 0)) * 0.5 + 26;
      const cones = document.createElement("div");
      cones.className = "prop-soccer-goal";
      cones.style.left = `${midX.toFixed(0)}px`;
      cones.style.top = `${midY.toFixed(0)}px`;
      cones.innerHTML = `
        <svg width="160" height="44" viewBox="0 0 160 44" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="80" cy="24" rx="68" ry="15" fill="rgba(34,197,94,0.16)" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-dasharray="6 4"/>
          <polygon points="18,30 24,10 30,30" fill="#f97316" stroke="#1e293b" stroke-width="2"/>
          <line x1="21" y1="20" x2="27" y2="20" stroke="#ffffff" stroke-width="2.2"/>
          <polygon points="130,30 136,10 142,30" fill="#f97316" stroke="#1e293b" stroke-width="2"/>
          <line x1="133" y1="20" x2="139" y2="20" stroke="#ffffff" stroke-width="2.2"/>
        </svg>`;
      dom.yardProps.appendChild(cones);

      const ball = document.createElement("div");
      ball.className = "prop-soccer-ball";
      ball.innerHTML = `
        <svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
          <circle cx="18" cy="18" r="15" fill="#ffffff" stroke="#1e293b" stroke-width="2.8"/>
          <polygon points="18,11 23,15 21,21 15,21 13,15" fill="#1e293b"/>
          <path d="M 18 3 L 18 11 M 5 14 L 13 15 M 31 14 L 23 15 M 9 29 L 15 21 M 27 29 L 21 21"
            stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      dom.yardProps.appendChild(ball);
    }

    if (meta.badmintonActors && meta.badmintonActors.length >= 2) {
      const b0 = meta.badmintonActors[0];
      const b1 = meta.badmintonActors[1];
      const netX = ((parseFloat(b0.style.left) || 0) + (parseFloat(b1.style.left) || 0)) * 0.5;
      const netY = ((parseFloat(b0.style.top) || 0) + (parseFloat(b1.style.top) || 0)) * 0.5 + 16;
      const net = document.createElement("div");
      net.className = "prop-badminton-net";
      net.style.left = `${netX.toFixed(0)}px`;
      net.style.top = `${netY.toFixed(0)}px`;
      net.innerHTML = `
        <svg width="84" height="54" viewBox="0 0 84 54" xmlns="http://www.w3.org/2000/svg">
          <rect x="6" y="8" width="72" height="22" fill="rgba(255,255,255,0.22)" stroke="#1e293b" stroke-width="1.8"/>
          <line x1="6" y1="8" x2="78" y2="8" stroke="#ffffff" stroke-width="4"/>
          <line x1="6" y1="15" x2="78" y2="15" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="6" y1="22" x2="78" y2="22" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="18" y1="8" x2="18" y2="30" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="30" y1="8" x2="30" y2="30" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="42" y1="8" x2="42" y2="30" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="54" y1="8" x2="54" y2="30" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="66" y1="8" x2="66" y2="30" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
          <line x1="6" y1="6" x2="6" y2="48" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
          <line x1="78" y1="6" x2="78" y2="48" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="6" cy="49" rx="5" ry="2.5" fill="#1e293b"/>
          <ellipse cx="78" cy="49" rx="5" ry="2.5" fill="#1e293b"/>
        </svg>`;
      dom.yardProps.appendChild(net);

      const birdie = document.createElement("div");
      birdie.className = "prop-badminton-birdie";
      birdie.innerHTML = `
        <svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
          <polygon points="14,19 4,3 24,3" fill="#ffffff" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
          <line x1="10" y1="4" x2="13" y2="18" stroke="#64748b" stroke-width="1.3"/>
          <line x1="18" y1="4" x2="15" y2="18" stroke="#64748b" stroke-width="1.3"/>
          <circle cx="14" cy="21" r="4.5" fill="#ef4444" stroke="#1e293b" stroke-width="2.2"/>
        </svg>`;
      dom.yardProps.appendChild(birdie);
    }

    if (meta.dacauActors && meta.dacauActors.length >= 2) {
      const dacau = document.createElement("div");
      dacau.className = "prop-dacau";
      dacau.innerHTML = `
        <svg viewBox="0 0 28 30" xmlns="http://www.w3.org/2000/svg">
          <path d="M 14 20 L 3 4 L 11 8 L 14 2 L 17 8 L 25 4 Z" fill="#facc15" stroke="#1e293b" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M 14 20 L 7 6 L 21 6 Z" fill="#ec4899" opacity="0.72"/>
          <ellipse cx="14" cy="23.5" rx="6.5" ry="3.6" fill="#22c55e" stroke="#1e293b" stroke-width="2.2"/>
        </svg>`;
      dom.yardProps.appendChild(dacau);
    }

    if (meta.hopscotchCenter) {
      const hop = document.createElement("div");
      hop.className = "prop-hopscotch";
      hop.style.left = `${meta.hopscotchCenter.x.toFixed(0)}px`;
      hop.style.top = `${(meta.hopscotchCenter.y + 18).toFixed(0)}px`;
      hop.innerHTML = `
        <svg width="110" height="44" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="13" width="18" height="18" rx="3" fill="rgba(254,240,138,0.28)" stroke="#ffffff" stroke-width="2"/>
          <rect x="24" y="4" width="18" height="17" rx="3" fill="rgba(147,197,253,0.28)" stroke="#ffffff" stroke-width="2"/>
          <rect x="24" y="23" width="18" height="17" rx="3" fill="rgba(252,165,165,0.28)" stroke="#ffffff" stroke-width="2"/>
          <rect x="44" y="13" width="18" height="18" rx="3" fill="rgba(134,239,172,0.28)" stroke="#ffffff" stroke-width="2"/>
          <rect x="64" y="4" width="18" height="17" rx="3" fill="rgba(196,181,253,0.28)" stroke="#ffffff" stroke-width="2"/>
          <rect x="64" y="23" width="18" height="17" rx="3" fill="rgba(253,186,116,0.28)" stroke="#ffffff" stroke-width="2"/>
          <circle cx="94" cy="22" r="11" fill="rgba(254,240,138,0.32)" stroke="#ffffff" stroke-width="2"/>
        </svg>`;
      dom.yardProps.appendChild(hop);
    }

    const pebble = document.createElement("div");
    pebble.className = "prop-flying-pebble";
    dom.yardProps.appendChild(pebble);
  }

  function renderArena() {
    const present = getPresentStudents();
    const rect = dom.arena.getBoundingClientRect();
    const width = rect.width || 960;
    const height = rect.height || 480;
    const { positions, meta } = computeYardLayout(present.length, width, height);

    updateChibiScale(present.length);
    dom.arena.innerHTML = "";

    const actors = [];
    present.forEach((student, idx) => {
      const actor = document.createElement("div");
      actor.className = "student-actor is-chatting";
      actor.dataset.id = student.id;
      actor.title = "Nhấn để đánh dấu tạm nghỉ/tham gia lại vòng này";
      actor.setAttribute("role", "button");
      actor.setAttribute("tabindex", "0");

      if (student.picked && state.settings.noRepeat) {
        actor.classList.add("is-picked");
      }

      const pos = positions[idx] || { x: width / 2, y: height * 0.5, facingLeft: false, activity: "spectator" };
      actor.dataset.activity = pos.activity || "spectator";
      if (pos.facingLeft) {
        actor.classList.add("is-facing-left");
      }
      if (pos.activity === "jumprope-jumper" || pos.activity === "hopscotch-jumper") {
        actor.classList.add("is-jumping-rope");
      } else if (pos.activity === "jumprope-turner") {
        actor.classList.add("is-turning-rope");
      } else if (pos.activity === "oanquan") {
        actor.classList.add("is-playing-oanquan");
      } else if (pos.activity === "badminton") {
        actor.classList.add("is-playing-badminton");
      } else if (pos.activity === "soccer") {
        actor.classList.add("is-playing-soccer");
      } else if (pos.activity === "dacau") {
        actor.classList.add("is-playing-dacau");
      } else if (pos.activity === "cheering" || pos.activity === "spectator") {
        actor.classList.add("is-cheering");
      }

      actor.dataset.baseX = String(Math.round(pos.x));
      actor.dataset.baseY = String(Math.round(pos.y));
      actor.style.left = `${pos.x.toFixed(1)}px`;
      actor.style.top = `${pos.y.toFixed(1)}px`;
      actor.style.zIndex = String(Math.round(pos.y / 4) + 10);

      const pill = document.createElement("div");
      pill.className = "student-name-pill";
      pill.textContent = student.name;

      const chibiWrap = document.createElement("div");
      chibiWrap.className = "chibi-wrap";
      chibiWrap.innerHTML = Sprites.createStudentSvg(student.name);

      actor.appendChild(pill);
      actor.appendChild(chibiWrap);

      actor.addEventListener("click", () => {
        if (isRunning) return;
        student.picked = !student.picked;
        persist();
        renderAll();
      });

      dom.arena.appendChild(actor);
      actors.push(actor);
    });

    activeYardMeta = {
      soccerActors: meta.soccerIdxs.map((i) => actors[i]).filter(Boolean),
      badmintonActors: meta.badmintonIdxs.map((i) => actors[i]).filter(Boolean),
      dacauActors: meta.dacauIdxs.map((i) => actors[i]).filter(Boolean),
      ropeTurnerActors: meta.ropeTurnerIdxs.map((i) => actors[i]).filter(Boolean),
      ropeJumperActors: meta.ropeJumperIdxs.map((i) => actors[i]).filter(Boolean),
      oanquanActors: meta.oanquanIdxs.map((i) => actors[i]).filter(Boolean),
      hopscotchCenter: meta.hopscotchCenter,
      oanquanCenter: meta.oanquanCenter,
      ropeSpan: meta.ropeSpan,
    };

    renderYardProps(activeYardMeta);
    if (!isRunning) {
      startRecessPropLoop();
    }
  }

  function populateClassSelects() {
    const classes = Array.isArray(state.classes) ? state.classes : [];
    const targets = [dom.selectActiveClass, dom.settingsSelectClass].filter(Boolean);
    targets.forEach((selectEl) => {
      selectEl.innerHTML = "";
      classes.forEach((cls) => {
        const opt = document.createElement("option");
        opt.value = cls.id;
        opt.textContent = `${cls.name} (${cls.students.length})`;
        selectEl.appendChild(opt);
      });
      selectEl.value = state.activeClassId;
    });
    const activeCls = Storage.getActiveClass(state);
    if (dom.inputClassName && activeCls) {
      dom.inputClassName.value = activeCls.name;
    }
  }

  function renderControls() {
    const presentCount = getPresentStudents().length;
    const remainingCount = getEligibleStudents().length;

    populateClassSelects();
    if (dom.selectActiveClass) dom.selectActiveClass.disabled = isRunning;

    dom.statRoster.innerHTML = `Có mặt: <strong>${presentCount}/${state.students.length}</strong>`;
    dom.statRemaining.innerHTML = `Còn lại: <strong>${remainingCount}</strong>`;

    dom.btnSpeed.textContent = SPEED_LABELS[state.settings.speed] || SPEED_LABELS.normal;
    dom.btnNoRepeat.classList.toggle("active", state.settings.noRepeat);
    dom.btnQuestion.classList.toggle("active", state.settings.showQuestion);
    dom.btnSound.classList.toggle("active", state.settings.soundEnabled);
    dom.btnSound.textContent = state.settings.soundEnabled ? "🔊 Âm thanh" : "🔇 Tắt tiếng";
    Sound.setMuted(!state.settings.soundEnabled);

    dom.btnStart.disabled = isRunning || presentCount === 0;
    if (!isRunning) {
      dom.btnStartText.textContent =
        remainingCount === 0 && presentCount > 0 ? "Vòng mới & Gọi tên!" : "Bắt đầu gọi tên!";
    }
  }

  function renderSettingsModalData() {
    populateClassSelects();
    dom.bulkStudentsInput.value = state.students.map((s) => s.name).join("\n");
    dom.bulkQuestionsInput.value = state.questions.join("\n");
    dom.selectSpeed.value = state.settings.speed;

    dom.attendanceList.innerHTML = "";
    state.students.forEach((student) => {
      const row = document.createElement("div");
      row.className = `attendance-item${student.present ? "" : " is-absent"}`;

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = student.present;
      checkbox.addEventListener("change", () => {
        student.present = checkbox.checked;
        row.classList.toggle("is-absent", !student.present);
        persist();
        renderArena();
        renderControls();
      });

      const nameSpan = document.createElement("span");
      nameSpan.textContent = student.name;

      label.appendChild(checkbox);
      label.appendChild(nameSpan);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-mini";
      removeBtn.textContent = "Xóa";
      removeBtn.addEventListener("click", () => {
        state.students = state.students.filter((s) => s.id !== student.id);
        persist();
        renderSettingsModalData();
        renderAll();
      });

      row.appendChild(label);
      row.appendChild(removeBtn);
      dom.attendanceList.appendChild(row);
    });

    if (state.history.length === 0) {
      dom.historyList.innerHTML = '<span class="history-empty">Chưa có học sinh nào được gọi.</span>';
    } else {
      dom.historyList.innerHTML = state.history
        .map((entry, idx) => `<div>${idx + 1}. <strong>${escapeHtml(entry.name)}</strong> <small>(${entry.time})</small></div>`)
        .join("");
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function renderAll() {
    renderArena();
    renderControls();
  }

  function pickRandomItem(list) {
    if (!list || list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  function getActorById(id) {
    return dom.arena.querySelector(`.student-actor[data-id="${CSS.escape(id)}"]`);
  }

  function clearComicBubbles() {
    dom.arena.querySelectorAll(".comic-bubble").forEach((b) => b.remove());
  }

  function addComicBubble(actorEl, text) {
    if (!actorEl) return;
    const existing = actorEl.querySelector(".comic-bubble");
    if (existing) existing.remove();
    const bubble = document.createElement("div");
    bubble.className = "comic-bubble";
    bubble.textContent = text;

    const actorX = parseFloat(actorEl.style.left) || 0;
    const arenaW = dom.arena.clientWidth || 960;
    if (actorX < arenaW * 0.24) {
      bubble.classList.add("bubble-left");
    } else if (actorX > arenaW * 0.76) {
      bubble.classList.add("bubble-right");
    }

    actorEl.appendChild(bubble);
  }

  /**
   * Assigns distinct (non-duplicated) comic bubbles to a random subset of actors.
   */
  function showUniqueBubbles(actors, linePool, maxCount) {
    if (!actors || actors.length === 0 || !linePool || linePool.length === 0) return;
    const chosenActors = actors.slice().sort(() => Math.random() - 0.5).slice(0, maxCount);
    const chosenLines = linePool.slice().sort(() => Math.random() - 0.5);
    chosenActors.forEach((actor, idx) => {
      addComicBubble(actor, chosenLines[idx % chosenLines.length]);
    });
  }

  /**
   * Ambient "Giờ ra chơi" loop: kids chat, gesture, and shift slightly in groups while Mực sleeps.
   */
  function runRecessTick() {
    if (isRunning) return;
    if (!dom.settingsModal.classList.contains("hidden") || !dom.resultModal.classList.contains("hidden")) {
      return;
    }

    const actors = Array.from(dom.arena.querySelectorAll(".student-actor"));
    if (actors.length === 0) return;

    clearComicBubbles();
    actors.forEach((a) => a.classList.remove("is-talking"));

    const speakers = actors.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(2, actors.length));
    speakers.forEach((a) => {
      a.classList.add("is-talking");
      const act = a.dataset.activity;
      const linePool = act === "soccer"
        ? Sprites.SOCCER_LINES
        : act === "badminton"
          ? Sprites.BADMINTON_LINES
          : act === "dacau"
            ? Sprites.DACAU_LINES
            : act === "jumprope-turner" || act === "jumprope-jumper"
              ? Sprites.JUMPROPE_LINES
              : act === "oanquan"
                ? Sprites.OANQUAN_LINES
                : Sprites.RECESS_LINES;
      addComicBubble(a, pickRandomItem(linePool));
    });

    // Subtle organic shifting of cheering/spectating kids only
    const movers = actors
      .filter((a) => a.dataset.activity === "cheering" || a.dataset.activity === "spectator")
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);
    movers.forEach((actor) => {
      const bx = Number(actor.dataset.baseX) || 0;
      const by = Number(actor.dataset.baseY) || 0;
      if (!bx || !by) return;
      const dx = Math.round((Math.random() - 0.5) * 10);
      const dy = Math.round((Math.random() - 0.5) * 5);
      actor.style.left = `${bx + dx}px`;
      actor.style.top = `${by + dy}px`;
    });
  }

  function startRecessChatter() {
    stopRecessChatter();
    global.setTimeout(runRecessTick, 450);
    recessIntervalId = global.setInterval(runRecessTick, 2400);
    startRecessPropLoop();
  }

  function stopRecessChatter() {
    if (recessIntervalId !== null) {
      global.clearInterval(recessIntervalId);
      recessIntervalId = null;
    }
  }

  function resetRound() {
    if (isRunning) return;
    state.students.forEach((s) => {
      s.picked = false;
    });
    persist();
    clearComicBubbles();
    dom.dogZone.style.transform = "translate(0, 0)";
    setDogState(
      "sleeping",
      "Zzz...",
      "🐾 MỰC ƠI ĐỪNG DẬY!",
      "Đã làm mới vòng chơi! Cả lớp trật tự nha, đừng để Mực nghe thấy!"
    );
    renderAll();
    startRecessChatter();
  }

  /**
   * 4-Act Game Sequence:
   * Act 1: Tiptoe around sleeping Mực -> squeak rubber chicken
   * Act 2: Mực wakes up growling ("Grừ... grừ..."), students freeze in panic ("Dạ... không phải em!")
   * Act 3: CHASE! ("Bị Mực rượt chạy toán loạn!") - Mực sprints on left chasing panicked kids across scrolling street
   * Act 4: Catch the unlucky student who lags behind!
   */
  function startRound() {
    if (isRunning) return;

    const present = getPresentStudents();
    if (present.length === 0) {
      alert("Chưa có học sinh nào có mặt. Hãy mở 'Cài đặt lớp' để thêm hoặc điểm danh!");
      return;
    }

    let eligible = getEligibleStudents();
    if (eligible.length === 0) {
      state.students.forEach((s) => {
        s.picked = false;
      });
      eligible = getEligibleStudents();
      renderAll();
    }

    stopRecessChatter();
    stopRecessPropLoop();
    if (accidentRafId !== null) {
      global.cancelAnimationFrame(accidentRafId);
      accidentRafId = null;
    }
    isRunning = true;
    dom.btnStart.disabled = true;
    if (dom.selectActiveClass) dom.selectActiveClass.disabled = true;
    dom.btnStartText.textContent = "Đang chơi giờ ra chơi...";
    dom.dogZone.style.transform = "translate(0, 0)";
    dom.rubberChicken.classList.remove("is-squished");
    if (dom.prankBurst) dom.prankBurst.classList.remove("is-visible");
    dom.app.classList.remove("stage-shake");
    clearComicBubbles();

    const allActors = Array.from(dom.arena.querySelectorAll(".student-actor"));
    const eligibleActors = allActors.filter((actor) => {
      const s = state.students.find((item) => item.id === actor.dataset.id);
      return s && (!state.settings.noRepeat || !s.picked);
    });

    allActors.forEach((actor) => {
      actor.classList.remove(
        "is-targeted", "is-caught", "is-panicked", "is-running-away",
        "is-stumbling", "is-tiptoe", "is-teasing", "is-kicking",
        "is-blown-back", "is-crouching", "is-chatting", "is-talking",
        "prank-kind-feather", "prank-kind-balloon", "prank-kind-bone", "prank-kind-duck"
      );
      actor.style.removeProperty("--run-lean");
      actor.style.removeProperty("--stride-dur");
      actor.style.removeProperty("--stride-delay");
    });

    const chosenStudent = pickRandomItem(eligible);
    const speedCfg = SPEED_CONFIG[state.settings.speed] || SPEED_CONFIG.normal;

    const meta = activeYardMeta || {
      soccerActors: [], badmintonActors: [], dacauActors: [],
      ropeTurnerActors: [], ropeJumperActors: [], oanquanActors: [], oanquanCenter: null,
    };
    const availableAccidents = [];
    if (meta.soccerActors.filter((a) => eligibleActors.includes(a)).length >= 1 && meta.soccerActors.length >= 2) {
      availableAccidents.push("soccer");
    }
    if (meta.badmintonActors.filter((a) => eligibleActors.includes(a)).length >= 1 && meta.badmintonActors.length >= 2) {
      availableAccidents.push("badminton");
    }
    if (meta.dacauActors.filter((a) => eligibleActors.includes(a)).length >= 1 && meta.dacauActors.length >= 2) {
      availableAccidents.push("dacau");
    }
    if (meta.ropeJumperActors.some((a) => eligibleActors.includes(a))) {
      availableAccidents.push("jumprope");
    }
    if (meta.oanquanActors.some((a) => eligibleActors.includes(a)) && meta.oanquanCenter) {
      availableAccidents.push("oanquan");
    }
    if (availableAccidents.length === 0) {
      availableAccidents.push("duck");
    }

    const filteredAccidents = availableAccidents.length > 1
      ? availableAccidents.filter((k) => k !== lastPrankKind)
      : availableAccidents;
    const accidentKind = pickRandomItem(filteredAccidents) || "duck";
    lastPrankKind = accidentKind;
    const accLines = Sprites.ACCIDENT_LINES[accidentKind];

    const arenaRect = dom.arena.getBoundingClientRect();
    const dogRect = dom.dogZone.getBoundingClientRect();
    const chickenRect = dom.rubberChicken.getBoundingClientRect();
    const chibiSize = parseFloat(dom.arena.style.getPropertyValue("--chibi-size")) || 92;

    const dogCenterX = dogRect.width
      ? dogRect.left - arenaRect.left + dogRect.width * 0.5
      : (arenaRect.width || 960) * 0.5;
    const dogCenterY = dogRect.height
      ? dogRect.top - arenaRect.top + dogRect.height * 0.55
      : (arenaRect.height || 480) * 0.82;
    const chickenX = chickenRect.width
      ? chickenRect.left - arenaRect.left + chickenRect.width * 0.5
      : dogCenterX + 66;
    const chickenY = chickenRect.height
      ? chickenRect.top - arenaRect.top + chickenRect.height * 0.5
      : dogCenterY + 26;

    // Select culprit actor from the corresponding activity group (independent of chosenStudent)
    let culpritActor = pickRandomItem(eligibleActors);
    if (accidentKind === "soccer") {
      const pool = meta.soccerActors.filter((a) => eligibleActors.includes(a));
      if (pool.length) culpritActor = pickRandomItem(pool);
    } else if (accidentKind === "badminton") {
      const pool = meta.badmintonActors.filter((a) => eligibleActors.includes(a));
      if (pool.length) culpritActor = pickRandomItem(pool);
    } else if (accidentKind === "dacau") {
      const pool = meta.dacauActors.filter((a) => eligibleActors.includes(a));
      if (pool.length) culpritActor = pickRandomItem(pool);
    } else if (accidentKind === "jumprope") {
      const pool = meta.ropeJumperActors.filter((a) => eligibleActors.includes(a));
      if (pool.length) culpritActor = pickRandomItem(pool);
    } else if (accidentKind === "oanquan") {
      const pool = meta.oanquanActors.filter((a) => eligibleActors.includes(a));
      if (pool.length) culpritActor = pickRandomItem(pool);
    }
    const culpritStudent = state.students.find((s) => s.id === culpritActor.dataset.id);
    const culpritName = culpritStudent ? culpritStudent.name : "bạn kia";

    const introHeaders = {
      soccer: ["⚽ ĐÁ BÓNG SÂN TRƯỜNG!", "Coi chừng! Nhóm đá bóng đang sút mạnh quá kìa!!"],
      badminton: ["🏸 ĐÁNH CẦU LÔNG SÂN TRƯỜNG!", "Cầu bay cao quá! Coi chừng đập cầu lạc hướng!!"],
      dacau: ["🦶 ĐÁ CẦU GIỜ RA CHƠI!", "Tâng cầu hăng quá! Coi chừng văng vô chỗ Mực nha!!"],
      jumprope: ["🪢 NHẢY DÂY GIỜ RA CHƠI!", "Quay dây nhanh lên! Coi chừng nhảy lấn sang chỗ Mực nha!!"],
      oanquan: ["🪨 CHƠI Ô ĂN QUAN!", "Tranh nhau ăn quan quá tay coi chừng văng đá!!"],
      duck: ["🐣 VUI CHƠI SÂN TRƯỜNG!", "Cẩn thận chân tay đừng làm chú Mực thức giấc nha!!"],
    };
    const [introTitle, introSub] = introHeaders[accidentKind];
    setDogState("sleeping", "Zzz...", introTitle, introSub);

    addComicBubble(culpritActor, accLines.buildup);
    const witnessPool = eligibleActors.filter((a) => a !== culpritActor);
    if (witnessPool.length > 0) {
      addComicBubble(pickRandomItem(witnessPool), pickRandomItem(
        accidentKind === "soccer" ? Sprites.SOCCER_LINES
          : accidentKind === "badminton" ? Sprites.BADMINTON_LINES
            : accidentKind === "dacau" ? Sprites.DACAU_LINES
              : accidentKind === "jumprope" ? Sprites.JUMPROPE_LINES
                : accidentKind === "oanquan" ? Sprites.OANQUAN_LINES
                  : Sprites.RECESS_LINES
      ));
    }

    function showPrankBurst(text) {
      if (!dom.prankBurst) return;
      dom.prankBurst.textContent = text;
      dom.prankBurst.classList.add("is-visible");
    }

    function triggerStageShake() {
      dom.app.classList.remove("stage-shake");
      void dom.app.offsetWidth;
      dom.app.classList.add("stage-shake");
    }

    // Keep all schoolyard props moving naturally during the brief buildup before the accident
    let buildupStart = null;
    function buildupPropsTick(ts) {
      if (!isRunning) return;
      if (buildupStart === null) buildupStart = ts;
      animateYardProjectiles((ts - buildupStart) / 1000, meta);
      accidentRafId = global.requestAnimationFrame(buildupPropsTick);
    }
    accidentRafId = global.requestAnimationFrame(buildupPropsTick);

    const ballEl = dom.yardProps ? dom.yardProps.querySelector(".prop-soccer-ball") : null;
    const birdieEl = dom.yardProps ? dom.yardProps.querySelector(".prop-badminton-birdie") : null;
    const dacauEl = dom.yardProps ? dom.yardProps.querySelector(".prop-dacau") : null;

    // Phase 2: The Accident hits sleeping Mực!
    global.setTimeout(() => {
      if (!isRunning) return;
      if (accidentRafId !== null) {
        global.cancelAnimationFrame(accidentRafId);
        accidentRafId = null;
      }

      if (accidentKind === "soccer" && ballEl) {
        culpritActor.classList.remove("is-facing-left", "is-playing-soccer");
        culpritActor.classList.add("is-kicking");
        Sound.playKick();

        const startX = parseFloat(culpritActor.style.left) || dogCenterX - 180;
        const startY = (parseFloat(culpritActor.style.top) || dogCenterY) + 24;
        const hitX = dogCenterX - 16;
        const hitY = dogCenterY - 20;
        let flyStart = null;

        function flyBall(ts) {
          if (!isRunning) return;
          if (flyStart === null) flyStart = ts;
          const t = Math.min(1, (ts - flyStart) / 460);
          const curX = startX + (hitX - startX) * t;
          const curY = startY + (hitY - startY) * t - Math.sin(t * Math.PI) * 95;
          ballEl.style.left = `${curX.toFixed(1)}px`;
          ballEl.style.top = `${curY.toFixed(1)}px`;
          ballEl.style.transform = `translate(-50%, -50%) rotate(${(t * 720).toFixed(0)}deg)`;

          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(flyBall);
          } else {
            accidentRafId = null;
            Sound.playBonk();
            showPrankBurst("BỘP!!");
            triggerStageShake();
            ballEl.style.left = `${(hitX - 52).toFixed(1)}px`;
            ballEl.style.top = `${(hitY + 34).toFixed(1)}px`;
            culpritActor.classList.remove("is-kicking");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "BỘP?! Đứa nào sút bóng?!", "⚽ BỘP!! SÚT BÓNG TRÚNG MỰC RỒI!!", "Toang thật rồi!! Quả bóng bay thẳng trúng đầu chú Mực!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(flyBall);
      } else if (accidentKind === "badminton" && birdieEl) {
        culpritActor.classList.remove("is-playing-badminton", "is-facing-left");
        culpritActor.classList.add("is-smashing");
        Sound.playBoing();

        const startX = (parseFloat(culpritActor.style.left) || dogCenterX - 200) + 18;
        const startY = (parseFloat(culpritActor.style.top) || dogCenterY - 120) - 24;
        const hitX = dogCenterX - 18;
        const hitY = dogCenterY - 14;
        let flyStart = null;

        function smashBirdie(ts) {
          if (!isRunning) return;
          if (flyStart === null) flyStart = ts;
          const t = Math.min(1, (ts - flyStart) / 420);
          const curX = startX + (hitX - startX) * t;
          const curY = startY + (hitY - startY) * t - Math.sin(t * Math.PI) * 55;
          birdieEl.style.left = `${curX.toFixed(1)}px`;
          birdieEl.style.top = `${curY.toFixed(1)}px`;
          birdieEl.style.transform = `translate(-50%, -50%) rotate(${(125 + t * 180).toFixed(0)}deg)`;

          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(smashBirdie);
          } else {
            accidentRafId = null;
            Sound.playBonk();
            showPrankBurst("BỘP!! ĐẬP CẦU!");
            triggerStageShake();
            culpritActor.classList.remove("is-smashing");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "Á?! Cái gì đập trúng mũi?!", "🏸 BỘP!! ĐẬP CẦU TRÚNG MỰC RỒI!!", "Chết dở!! Cú đập cầu lông bay thẳng vô mũi chú Mực!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(smashBirdie);
      } else if (accidentKind === "dacau" && dacauEl) {
        culpritActor.classList.remove("is-playing-dacau");
        culpritActor.classList.add("is-kicking", "is-facing-left");
        Sound.playKick();

        const startX = parseFloat(culpritActor.style.left) || dogCenterX + 180;
        const startY = (parseFloat(culpritActor.style.top) || dogCenterY - 120) + 16;
        const hitX = dogCenterX + 18;
        const hitY = dogCenterY - 22;
        let flyStart = null;

        function flyDacau(ts) {
          if (!isRunning) return;
          if (flyStart === null) flyStart = ts;
          const t = Math.min(1, (ts - flyStart) / 440);
          const curX = startX + (hitX - startX) * t;
          const curY = startY + (hitY - startY) * t - Math.sin(t * Math.PI) * 75;
          dacauEl.style.left = `${curX.toFixed(1)}px`;
          dacauEl.style.top = `${curY.toFixed(1)}px`;
          dacauEl.style.transform = `translate(-50%, -50%) rotate(${(t * 540).toFixed(0)}deg)`;

          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(flyDacau);
          } else {
            accidentRafId = null;
            Sound.playBonk();
            showPrankBurst("PHỊCH!!");
            triggerStageShake();
            culpritActor.classList.remove("is-kicking");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "PHỊCH?! Trái cầu ở đâu bay tới?!", "🦶 PHỊCH!! ĐÁ CẦU TRÚNG TAI MỰC!!", "Toang rồi!! Trái cầu văng thẳng trúng tai chú Mực!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(flyDacau);
      } else if (accidentKind === "jumprope") {
        culpritActor.classList.remove("is-jumping-rope");
        culpritActor.classList.add("is-tiptoe", "is-facing-left");
        const startX = parseFloat(culpritActor.style.left) || dogCenterX + 180;
        const startY = parseFloat(culpritActor.style.top) || dogCenterY;
        const tailX = dogCenterX + 68;
        const tailY = dogCenterY - chibiSize * 0.16;
        let hopStart = null;

        function hopToTail(ts) {
          if (!isRunning) return;
          if (hopStart === null) hopStart = ts;
          const t = Math.min(1, (ts - hopStart) / 480);
          const curX = startX + (tailX - startX) * t;
          const curY = startY + (tailY - startY) * t - Math.sin(t * Math.PI) * 58;
          culpritActor.style.left = `${curX.toFixed(1)}px`;
          culpritActor.style.top = `${curY.toFixed(1)}px`;
          culpritActor.style.zIndex = String(Math.round(curY / 4) + 120);

          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(hopToTail);
          } else {
            accidentRafId = null;
            Sound.playYelp();
            showPrankBurst("ÁO!! GIẪM ĐUÔI!");
            triggerStageShake();
            culpritActor.classList.remove("is-tiptoe");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "ÁO!! Đau đuôi quá!!", "🪢 Á!! NHẢY TRÚNG ĐUÔI MỰC RỒI!!", "Chết dở!! Bạn nhảy dây đáp thẳng lên đuôi chú Mực!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(hopToTail);
      } else if (accidentKind === "oanquan") {
        const pebbleEl = dom.yardProps ? dom.yardProps.querySelector(".prop-flying-pebble") : null;
        Sound.playBoing();
        const startX = meta.oanquanCenter ? meta.oanquanCenter.x : dogCenterX;
        const startY = meta.oanquanCenter ? meta.oanquanCenter.y + 12 : dogCenterY - 120;
        const hitX = dogCenterX - 24;
        const hitY = dogCenterY - 16;

        if (pebbleEl) pebbleEl.classList.add("is-active");
        let pebStart = null;
        function flyPebble(ts) {
          if (!isRunning) return;
          if (pebStart === null) pebStart = ts;
          const t = Math.min(1, (ts - pebStart) / 420);
          if (pebbleEl) {
            const curX = startX + (hitX - startX) * t;
            const curY = startY + (hitY - startY) * t - Math.sin(t * Math.PI) * 60;
            pebbleEl.style.left = `${curX.toFixed(1)}px`;
            pebbleEl.style.top = `${curY.toFixed(1)}px`;
          }
          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(flyPebble);
          } else {
            accidentRafId = null;
            if (pebbleEl) pebbleEl.classList.remove("is-active");
            Sound.playBonk();
            showPrankBurst("CỐP!!");
            triggerStageShake();
            culpritActor.classList.remove("is-playing-oanquan");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "CỐP?! Ai ném sỏi thế?!", "🪨 CỐP!! SỎI BAY TRÚNG MŨI MỰC!!", "Chơi ô ăn quan hăng quá làm văng sỏi trúng mũi Mực rồi!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(flyPebble);
      } else {
        // Duck stumble accident
        culpritActor.classList.remove("is-jumping-rope", "is-playing-oanquan");
        culpritActor.classList.add("is-tiptoe");
        const startX = parseFloat(culpritActor.style.left) || dogCenterX + 120;
        const startY = parseFloat(culpritActor.style.top) || dogCenterY;
        const endX = chickenX + (startX >= chickenX ? 20 : -22);
        const endY = chickenY - chibiSize * 0.34;
        if (startX >= chickenX) culpritActor.classList.add("is-facing-left");

        let stepStart = null;
        function tripToDuck(ts) {
          if (!isRunning) return;
          if (stepStart === null) stepStart = ts;
          const t = Math.min(1, (ts - stepStart) / 460);
          const curX = startX + (endX - startX) * t;
          const curY = startY + (endY - startY) * t;
          culpritActor.style.left = `${curX.toFixed(1)}px`;
          culpritActor.style.top = `${curY.toFixed(1)}px`;
          culpritActor.style.zIndex = String(Math.round(curY / 4) + 120);
          if (t < 1) {
            accidentRafId = global.requestAnimationFrame(tripToDuck);
          } else {
            accidentRafId = null;
            dom.rubberChicken.classList.add("is-squished");
            Sound.playSqueak();
            showPrankBurst("CHÍP!!");
            culpritActor.classList.remove("is-tiptoe");
            culpritActor.classList.add("is-panicked");
            clearComicBubbles();
            addComicBubble(culpritActor, accLines.impact);
            if (witnessPool.length > 0) addComicBubble(witnessPool[0], accLines.witness);
            setDogState("stirring", "Gì kêu CHÍP thế?!", "🐥 CHÍP!! LỠ ĐẠP CON VỊT RỒI!!", "Toang thật rồi!! Tiếng con vịt làm Mực giật mình tỉnh giấc!!");
            global.setTimeout(startAct2PanicFreeze, 550);
          }
        }
        accidentRafId = global.requestAnimationFrame(tripToDuck);
      }
    }, speedCfg.buildupMs);

    // ACT 2: Mực wakes up growling, students freeze in blue-faced panic & blame the culprit!
    function startAct2PanicFreeze() {
      if (dom.prankBurst) dom.prankBurst.classList.remove("is-visible");
      clearComicBubbles();
      eligibleActors.forEach((actor) => {
        actor.classList.remove(
          "is-tiptoe", "is-teasing", "is-kicking", "is-smashing",
          "is-jumping-rope", "is-turning-rope", "is-playing-soccer",
          "is-playing-badminton", "is-playing-dacau", "is-playing-oanquan",
          "is-cheering", "is-blown-back", "is-crouching", "is-targeted", "is-facing-left"
        );
        actor.classList.add("is-panicked");
      });

      addComicBubble(culpritActor, "Dạ... em lỡ tay thôi mà Mực ơi!!");
      const blamers = eligibleActors.filter((a) => a !== culpritActor);
      if (blamers.length > 0) {
        addComicBubble(pickRandomItem(blamers), `Bạn ${culpritName} làm đó Mực ơi!!`);
      }
      if (blamers.length > 1) {
        showUniqueBubbles(blamers, Sprites.PANIC_LINES, 1);
      }

      const angryDogLines = {
        soccer: "Grừ... Đứa nào sút bóng vào mặt tao?!",
        badminton: "Grừ... Đứa nào đập cầu vào mũi tao?!",
        dacau: "Grừ... Đứa nào đá cầu trúng tai tao?!",
        jumprope: "Grừ... Đứa nào giẫm đuôi tao?!",
        oanquan: "Grừ... Đứa nào ném sỏi vào mũi tao?!",
        duck: "Grừ... Đứa nào phá giấc ngủ của tao?!",
      };

      setDogState(
        "awake",
        angryDogLines[accidentKind] || "Grừ... Đứa nào làm tao dậy?!",
        "🔥 MỰC TỈNH GIẤC RỒI!!",
        "Chú Mực nổi điên rồi! Cả lớp chạy mau không bị bắt trúng!!"
      );
      triggerStageShake();
      Sound.playBark();

      global.setTimeout(startAct3Chase, speedCfg.panicDelay);
    }

    // ACT 3: BỊ MỰC RƯỢT CHẠY TOÁN LOẠN! (60fps steering & realistic crowd running)
    function startAct3Chase() {
      dom.btnStartText.textContent = "Đang rượt bắt!!";
      clearComicBubbles();

      if (chaseRafId !== null) {
        global.cancelAnimationFrame(chaseRafId);
        chaseRafId = null;
      }

      const rect = dom.arena.getBoundingClientRect();
      const width = rect.width || 960;
      const height = rect.height || 480;
      const chibiSize = parseFloat(dom.arena.style.getPropertyValue("--chibi-size")) || 92;

      const dogRect = dom.dogZone.getBoundingClientRect();
      const dogCenterBaseX = width * 0.5;
      const dogCenterBaseY = height - 14 - (dogRect.height || 175) * 0.5;

      let dogX = dogCenterBaseX;
      let dogY = dogCenterBaseY;
      let dogVx = 0;
      let dogVy = 0;

      const chosenActor = getActorById(chosenStudent.id);

      // Already-picked students jog smoothly to the upper sidewalk to cheer safely
      const sidelineRunners = allActors
        .filter((actor) => !eligibleActors.includes(actor))
        .map((actor, idx, list) => {
          actor.classList.remove(
            "is-jumping-rope", "is-turning-rope", "is-playing-soccer",
            "is-playing-badminton", "is-playing-dacau", "is-playing-oanquan",
            "is-cheering", "is-kicking", "is-smashing", "is-chatting", "is-talking"
          );
          return {
            actor,
            x: parseFloat(actor.style.left) || width * 0.5,
            y: parseFloat(actor.style.top) || height * 0.5,
            targetX: width * (0.14 + ((idx + 0.5) / Math.max(1, list.length)) * 0.72),
            targetY: height * (0.23 + (idx % 2) * 0.035),
          };
        });

      // Order eligible runners by current Y so they take natural non-crossing lanes inside concrete yard
      const sortedEligible = eligibleActors
        .slice()
        .sort((a, b) => (parseFloat(a.style.top) || 0) - (parseFloat(b.style.top) || 0));

      const laneMinY = height * 0.41;
      const laneMaxY = height * 0.85;

      const runners = sortedEligible.map((actor, idx) => {
        const startX = parseFloat(actor.style.left) || width * 0.5;
        const startY = parseFloat(actor.style.top) || height * 0.5;
        const isTarget = actor === chosenActor;

        const laneT = sortedEligible.length === 1 ? 0.58 : idx / (sortedEligible.length - 1);
        const laneY = laneMinY + laneT * (laneMaxY - laneMinY) + (Math.random() - 0.5) * 12;

        // Realistic individual pace & stride cadence
        const speedFactor = isTarget ? 0.94 : 0.92 + Math.random() * 0.24;
        const strideDur = (0.24 / speedFactor).toFixed(3);
        const strideDelay = (-Math.random() * 0.24).toFixed(3);

        actor.classList.remove("is-panicked", "is-stumbling");
        actor.classList.add("is-running-away");
        actor.style.setProperty("--stride-dur", `${strideDur}s`);
        actor.style.setProperty("--stride-delay", `${strideDelay}s`);
        actor.style.setProperty("--run-lean", "12deg");

        // Initial startled burst away from Mực!
        const awayAngle = Math.atan2(startY - dogCenterBaseY, startX - dogCenterBaseX);
        const burstVx = Math.max(110, Math.cos(awayAngle) * 200 + 150);
        const burstVy = Math.sin(awayAngle) * 130;

        return {
          actor,
          isTarget,
          x: startX,
          y: startY,
          vx: burstVx,
          vy: burstVy,
          laneY: Math.min(laneMaxY, Math.max(laneMinY, laneY)),
          packXFrac: isTarget ? 0.58 : 0.54 + Math.random() * 0.33,
          speedFactor,
          phase: Math.random() * Math.PI * 2,
          weaveFreq: 1.5 + Math.random() * 1.0,
          surgeFreq: 1.1 + Math.random() * 1.1,
        };
      });

      const targetRunner = runners.find((r) => r.isTarget) || runners[0];

      setDogState(
        "chasing",
        "Gâu! Đứng lại!",
        "🏃 BỊ MỰC RƯỢT CHẠY TOÁN LOẠN!",
        "Chạy mau lên! Ai chạy chậm nhất sẽ bị Mực bắt trúng!"
      );

      const totalChaseMs = Math.max(2200, speedCfg.chaseBeats * speedCfg.chaseInterval);
      const soundIntervalMs = Math.max(320, speedCfg.chaseInterval * 0.72);
      const sepRadiusX = Math.max(52, chibiSize * 0.82);
      const sepRadiusY = Math.max(30, chibiSize * 0.44);

      let startTime = null;
      let lastTime = null;
      let nextSoundAt = 0;
      let soundBeat = 0;
      let bubbleStage = 0;
      let stumbleTriggered = false;

      function updateActiveBubbleEdge(actor, x) {
        const bubble = actor.querySelector(".comic-bubble");
        if (!bubble) return;
        bubble.classList.toggle("bubble-left", x < width * 0.24);
        bubble.classList.toggle("bubble-right", x > width * 0.76);
      }

      function stepChase(timestamp) {
        if (!isRunning) {
          chaseRafId = null;
          return;
        }
        if (startTime === null) {
          startTime = timestamp;
          lastTime = timestamp;
        }

        const elapsed = timestamp - startTime;
        const dt = Math.min(0.04, Math.max(0.004, (timestamp - lastTime) / 1000));
        lastTime = timestamp;

        const elapsedSec = elapsed / 1000;
        const progress = Math.min(1, elapsed / totalChaseMs);

        // Smoothly move already-picked classmates out of the running lane
        sidelineRunners.forEach((sr) => {
          const ease = 1 - Math.exp(-5.5 * dt);
          sr.x += (sr.targetX - sr.x) * ease;
          sr.y += (sr.targetY - sr.y) * ease;
          sr.actor.style.left = `${sr.x.toFixed(1)}px`;
          sr.actor.style.top = `${sr.y.toFixed(1)}px`;
          sr.actor.style.zIndex = String(Math.round(sr.y / 4) + 10);
        });

        // Update each sprinting student with steering, separation & dog avoidance
        for (let i = 0; i < runners.length; i += 1) {
          const r = runners[i];

          let desiredXFrac = r.packXFrac;
          let driveGain = 3.2 * r.speedFactor;

          if (r.isTarget) {
            if (progress >= 0.72) {
              // Stumble & lose speed while classmates pull ahead
              desiredXFrac = 0.42;
              driveGain = 2.5;
              if (!stumbleTriggered) {
                stumbleTriggered = true;
                r.actor.classList.add("is-stumbling");
                r.actor.style.setProperty("--stride-dur", "0.35s");
                addComicBubble(r.actor, pickRandomItem(Sprites.STUMBLE_LINES));
              }
            } else if (progress >= 0.48) {
              const fatigueT = (progress - 0.48) / 0.24;
              desiredXFrac = r.packXFrac - fatigueT * 0.14;
              driveGain = 2.6;
              r.actor.style.setProperty("--stride-dur", `${(0.25 + fatigueT * 0.08).toFixed(3)}s`);
            }
          } else if (progress >= 0.52) {
            // Other classmates sprint harder to pull ahead
            desiredXFrac = Math.min(0.91, r.packXFrac + 0.09);
          }

          const surgeOffset = Math.sin(elapsedSec * r.surgeFreq + r.phase) * width * 0.065;
          const targetX = width * desiredXFrac + surgeOffset;
          const targetY = r.laneY + Math.sin(elapsedSec * r.weaveFreq + r.phase * 1.4) * 15;

          let fx = (targetX - r.x) * driveGain;
          let fy = (targetY - r.y) * 3.4;

          // Crowd separation so students step around each other instead of stacking
          for (let j = 0; j < runners.length; j += 1) {
            if (i === j) continue;
            const other = runners[j];
            const dx = r.x - other.x;
            const dy = r.y - other.y;
            const nx = dx / sepRadiusX;
            const ny = dy / sepRadiusY;
            const distSq = nx * nx + ny * ny;
            if (distSq < 1 && distSq > 0.0001) {
              const dist = Math.sqrt(distSq);
              const push = (1 - dist) * 260;
              fx += (nx / dist) * push;
              fy += (ny / dist) * push * 0.9;
            } else if (distSq <= 0.0001) {
              fx += (i % 2 === 0 ? 1 : -1) * 90;
              fy += (i % 3 === 0 ? 1 : -1) * 90;
            }
          }

          // Dodging away from Mực if close to the dog's jaws
          const dDogX = r.x - dogX;
          const dDogY = r.y - dogY;
          if (dDogX > -50 && dDogX < 145 && Math.abs(dDogY) < 105) {
            const avoidWeight = (1 - Math.abs(dDogY) / 105) * 340;
            fx += avoidWeight;
            fy += (dDogY >= 0 ? 1 : -1) * avoidWeight * 0.75;
          }

          // Integrate velocity with realistic running inertia
          r.vx += (fx - r.vx * 3.8) * dt;
          r.vy += (fy - r.vy * 3.8) * dt;

          r.x += r.vx * dt;
          r.y += r.vy * dt;

          const minX = width * 0.14;
          const maxX = width * 0.91;
          const minY = height * 0.39;
          const maxY = height * 0.86;

          if (r.x < minX) {
            r.x = minX;
            r.vx = Math.max(0, r.vx);
          } else if (r.x > maxX) {
            r.x = maxX;
            r.vx = Math.min(0, r.vx);
          }
          if (r.y < minY) {
            r.y = minY;
            r.vy = Math.max(0, r.vy);
          } else if (r.y > maxY) {
            r.y = maxY;
            r.vy = Math.min(0, r.vy);
          }

          r.actor.style.left = `${r.x.toFixed(1)}px`;
          r.actor.style.top = `${r.y.toFixed(1)}px`;
          r.actor.style.zIndex = String(Math.round(r.y / 4) + 20);

          if (!(r.isTarget && stumbleTriggered)) {
            const leanDeg = Math.max(4, Math.min(16, 11.5 + r.vx / 60));
            r.actor.style.setProperty("--run-lean", `${leanDeg.toFixed(1)}deg`);
          }
          updateActiveBubbleEdge(r.actor, r.x);
        }

        // Mực active pursuit steering (kept inside concrete yard)
        let desiredDogX = Math.max(width * 0.17, 130);
        let desiredDogY = height * 0.62 + Math.sin(elapsedSec * 2.4) * (height * 0.08);
        let dogScale = 1;

        if (targetRunner) {
          if (progress >= 0.84) {
            // Final lunge right onto the lagging student!
            const lungeT = (progress - 0.84) / 0.16;
            desiredDogX = Math.max(width * 0.17, targetRunner.x - (132 - lungeT * 46));
            desiredDogY = targetRunner.y + 8;
            dogScale = 1 + lungeT * 0.07;
          } else if (progress >= 0.45) {
            const lockT = (progress - 0.45) / 0.39;
            desiredDogX = Math.max(width * 0.17, (width * 0.17) + lockT * Math.max(0, targetRunner.x - 135 - width * 0.17));
            desiredDogY = targetRunner.y + 10;
          } else {
            // Early chase: Mực tracks the general center of the trailing pack
            const packAvgY = runners.reduce((sum, r) => sum + r.y, 0) / Math.max(1, runners.length);
            desiredDogY = packAvgY + Math.sin(elapsedSec * 3.1) * 24;
          }
        }
        desiredDogY = Math.min(height * 0.83, Math.max(height * 0.44, desiredDogY));

        const dogFx = (desiredDogX - dogX) * 4.5;
        const dogFy = (desiredDogY - dogY) * 4.2;
        dogVx += (dogFx - dogVx * 4.2) * dt;
        dogVy += (dogFy - dogVy * 4.2) * dt;
        dogX += dogVx * dt;
        dogY += dogVy * dt;

        const tx = dogX - dogCenterBaseX;
        const ty = dogY - dogCenterBaseY;
        dom.dogZone.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${dogScale.toFixed(3)})`;

        // Periodic chase sound & panic bubbles
        if (elapsed >= nextSoundAt && progress < 0.94) {
          Sound.playChaseStep(soundBeat);
          soundBeat += 1;
          nextSoundAt = elapsed + soundIntervalMs;
        }

        if (bubbleStage === 0 && progress >= 0.22 && eligibleActors.length > 0) {
          bubbleStage = 1;
          const runnerPool = eligibleActors.filter((a) => a !== culpritActor);
          const speaker = pickRandomItem(runnerPool.length ? runnerPool : eligibleActors);
          addComicBubble(
            speaker,
            speaker !== culpritActor
              ? `Bắt bạn ${culpritName} đi Mực ơi!!`
              : pickRandomItem(Sprites.CHASE_LINES)
          );
        } else if (bubbleStage === 1 && progress >= 0.5 && eligibleActors.length > 1) {
          bubbleStage = 2;
          const nonTarget = eligibleActors.filter((a) => a !== chosenActor);
          addComicBubble(pickRandomItem(nonTarget.length ? nonTarget : eligibleActors), pickRandomItem(Sprites.CHASE_LINES));
        }

        if (progress >= 1) {
          chaseRafId = null;
          finishCatch(chosenStudent, chosenActor);
          return;
        }

        chaseRafId = global.requestAnimationFrame(stepChase);
      }

      chaseRafId = global.requestAnimationFrame(stepChase);
    }
  }

  function finishCatch(chosenStudent, chosenActor) {
    if (chaseRafId !== null) {
      global.cancelAnimationFrame(chaseRafId);
      chaseRafId = null;
    }
    if (dom.prankBurst) dom.prankBurst.classList.remove("is-visible");
    dom.app.classList.remove("stage-shake");
    clearComicBubbles();
    const allActors = Array.from(dom.arena.querySelectorAll(".student-actor"));
    allActors.forEach((actor) => {
      actor.classList.remove(
        "is-running-away", "is-stumbling", "is-tiptoe", "is-teasing", "is-kicking", "is-smashing",
        "is-jumping-rope", "is-turning-rope", "is-playing-soccer", "is-playing-badminton",
        "is-playing-dacau", "is-playing-oanquan", "is-cheering", "is-blown-back", "is-crouching",
        "prank-kind-feather", "prank-kind-balloon", "prank-kind-bone", "prank-kind-duck"
      );
      actor.style.removeProperty("--run-lean");
      actor.style.removeProperty("--stride-dur");
      actor.style.removeProperty("--stride-delay");
    });

    if (chosenActor) {
      chosenActor.classList.add("is-panicked", "is-caught");
      addComicBubble(chosenActor, pickRandomItem(Sprites.CAUGHT_BUBBLES));
    }

    setDogState(
      "awake",
      "GÂU! Bắt được rồi!",
      "🐶 MỰC ĐÃ BẮT ĐƯỢC BẠN!",
      `Á à! Bạn ${chosenStudent.name} chạy chậm nhất nên bị Mực bắt trúng!`
    );
    dom.app.classList.add("state-caught-right");

    Sound.playBark();
    global.setTimeout(() => Sound.playWin(), 250);
    launchConfetti();

    lastCaughtStudentId = chosenStudent.id;
    if (state.settings.noRepeat) {
      chosenStudent.picked = true;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    state.history.unshift({ name: chosenStudent.name, time: timeStr });
    if (state.history.length > 50) state.history.pop();
    persist();

    const speedCfg = SPEED_CONFIG[state.settings.speed] || SPEED_CONFIG.normal;
    global.setTimeout(() => {
      openResultModal(chosenStudent);
      isRunning = false;
      renderControls();
    }, speedCfg.catchDelay);
  }

  function openResultModal(student) {
    dom.resultAvatarPreview.innerHTML = Sprites.createStudentSvg(student.name);
    dom.resultStudentName.textContent = student.name;

    const showChallenge = state.settings.showQuestion && state.questions.length > 0;
    dom.resultChallengeBox.classList.toggle("hidden", !showChallenge);
    if (showChallenge) {
      dom.resultQuestionText.textContent = pickRandomItem(state.questions);
    }

    dom.btnResultKeep.style.display = state.settings.noRepeat ? "inline-flex" : "none";
    dom.resultModal.classList.remove("hidden");
  }

  function closeResultModal() {
    dom.resultModal.classList.add("hidden");
    dom.dogZone.style.transform = "translate(0, 0)";
    dom.rubberChicken.classList.remove("is-squished");
    clearComicBubbles();
    setDogState(
      "sleeping",
      "Zzz...",
      "🐾 MỰC ƠI ĐỪNG DẬY!",
      "Suỵt... Cả lớp trật tự nha, làm Mực thức giấc là lên bảng trả bài đó!"
    );
    renderAll();
    startRecessChatter();
  }

  // ==================== CONFETTI ====================
  function launchConfetti() {
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = global.innerWidth;
    canvas.height = global.innerHeight;

    const colors = ["#ef4444", "#f59e0b", "#22c55e", "#0ea5e9", "#ec4899", "#fde047"];
    const pieces = Array.from({ length: 95 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 220,
      y: canvas.height / 2 - 40,
      vx: (Math.random() - 0.5) * 14,
      vy: Math.random() * -12 - 3,
      size: Math.random() * 8 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vr: (Math.random() - 0.5) * 12,
      alpha: 1,
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.36;
        p.rotation += p.vr;
        if (frame > 55) p.alpha -= 0.02;
        if (p.alpha <= 0 || p.y > canvas.height + 20) return;

        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });

      frame += 1;
      if (alive && frame < 130) {
        global.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    global.requestAnimationFrame(tick);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    } else {
      document.exitFullscreen().catch(() => { });
    }
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    dom.btnStart.addEventListener("click", startRound);

    if (dom.rubberChicken) {
      dom.rubberChicken.addEventListener("click", () => {
        if (isRunning) return;
        dom.rubberChicken.classList.add("is-squished");
        Sound.playSqueak();
        dom.dogBubble.textContent = "Ưm... đừng bóp con vịt!";
        global.setTimeout(() => {
          if (!isRunning) {
            dom.rubberChicken.classList.remove("is-squished");
            dom.dogBubble.textContent = "Zzz...";
          }
        }, 1200);
      });
    }

    if (dom.dogCharacter) {
      dom.dogCharacter.addEventListener("click", () => {
        if (isRunning) return;
        Sound.playStir();
        setDogState("stirring", "Gừ... đừng chọc tui ngủ!");
        global.setTimeout(() => {
          if (!isRunning) {
            setDogState("sleeping", "Zzz...");
          }
        }, 1100);
      });
    }

    dom.btnSpeed.addEventListener("click", () => {
      if (isRunning) return;
      const order = ["normal", "suspense", "fast"];
      const nextIdx = (order.indexOf(state.settings.speed) + 1) % order.length;
      state.settings.speed = order[nextIdx];
      persist();
      renderControls();
    });

    dom.btnNoRepeat.addEventListener("click", () => {
      state.settings.noRepeat = !state.settings.noRepeat;
      persist();
      renderAll();
    });

    dom.btnQuestion.addEventListener("click", () => {
      state.settings.showQuestion = !state.settings.showQuestion;
      persist();
      renderControls();
    });

    dom.btnSound.addEventListener("click", () => {
      state.settings.soundEnabled = !state.settings.soundEnabled;
      persist();
      renderControls();
    });

    dom.btnResetRound.addEventListener("click", resetRound);
    dom.btnFullscreen.addEventListener("click", toggleFullscreen);

    dom.btnRerollQuestion.addEventListener("click", () => {
      if (state.questions.length === 0) return;
      dom.resultQuestionText.textContent = pickRandomItem(state.questions);
    });

    dom.btnResultKeep.addEventListener("click", () => {
      const student = state.students.find((s) => s.id === lastCaughtStudentId);
      if (student) {
        student.picked = false;
        persist();
      }
      closeResultModal();
    });

    dom.btnResultAbsent.addEventListener("click", () => {
      const student = state.students.find((s) => s.id === lastCaughtStudentId);
      if (student) {
        student.present = false;
        student.picked = false;
        persist();
      }
      closeResultModal();
    });

    dom.btnResultNext.addEventListener("click", closeResultModal);

    dom.btnSettings.addEventListener("click", () => {
      if (isRunning) return;
      renderSettingsModalData();
      dom.settingsModal.classList.remove("hidden");
    });

    dom.btnCloseSettings.addEventListener("click", () => {
      dom.settingsModal.classList.add("hidden");
    });

    dom.settingsModal.addEventListener("click", (e) => {
      if (e.target === dom.settingsModal) {
        dom.settingsModal.classList.add("hidden");
      }
    });

    dom.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.tab;
        dom.tabBtns.forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        dom.tabPanels.forEach((panel) => {
          panel.classList.toggle("active", panel.id === targetId);
        });
      });
    });

    dom.btnReplaceStudents.addEventListener("click", () => {
      const names = Import.parseInputText(dom.bulkStudentsInput.value, "students");
      if (names.length === 0) {
        alert("Vui lòng nhập ít nhất 1 tên học sinh!");
        return;
      }
      state.students = names.map(Storage.createStudentRecord);
      persist();
      renderSettingsModalData();
      renderAll();
    });

    dom.btnAppendStudents.addEventListener("click", () => {
      const names = Import.parseInputText(dom.bulkStudentsInput.value, "students");
      if (names.length === 0) return;
      const existingLower = new Set(state.students.map((s) => s.name.toLowerCase()));
      const additions = names
        .filter((name) => !existingLower.has(name.toLowerCase()))
        .map(Storage.createStudentRecord);
      if (additions.length === 0) {
        alert("Các tên vừa nhập đều đã có trong danh sách!");
        return;
      }
      state.students = state.students.concat(additions);
      persist();
      renderSettingsModalData();
      renderAll();
    });

    function setImportStatus(el, message, tone) {
      if (!el) return;
      el.textContent = message;
      el.classList.remove("is-success", "is-error");
      if (tone === "success") el.classList.add("is-success");
      if (tone === "error") el.classList.add("is-error");
    }

    async function handleFileImport(file, mode, textareaEl, statusEl, inputEl) {
      if (!file) return;
      setImportStatus(statusEl, `⏳ Đang đọc "${file.name}"...`, "");
      try {
        const result = await Import.parseFile(file, mode);
        if (!result.entries.length) {
          setImportStatus(statusEl, `⚠️ Không tìm thấy dòng dữ liệu nào trong "${result.fileName}".`, "error");
          return;
        }
        textareaEl.value = result.entries.join("\n");
        const label = mode === "questions" ? "câu hỏi" : "học sinh";
        const hint = mode === "questions"
          ? 'bấm "Lưu bộ câu hỏi" bên dưới để áp dụng!'
          : 'bấm "Lưu & Thay thế danh sách" hoặc "Thêm nối tiếp"!';
        setImportStatus(
          statusEl,
          `✅ Đã nạp ${result.entries.length} ${label} từ "${result.fileName}" — ${hint}`,
          "success"
        );
      } catch (err) {
        setImportStatus(statusEl, `❌ ${err.message || "Không đọc được file."}`, "error");
      } finally {
        if (inputEl) inputEl.value = "";
      }
    }

    function bindDropzone(dropzoneEl, inputEl, btnEl, mode, textareaEl, statusEl) {
      if (btnEl && inputEl) {
        btnEl.addEventListener("click", () => inputEl.click());
        inputEl.addEventListener("change", () => {
          const file = inputEl.files && inputEl.files[0];
          handleFileImport(file, mode, textareaEl, statusEl, inputEl);
        });
      }
      if (!dropzoneEl) return;
      dropzoneEl.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzoneEl.classList.add("is-dragover");
      });
      dropzoneEl.addEventListener("dragleave", () => {
        dropzoneEl.classList.remove("is-dragover");
      });
      dropzoneEl.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzoneEl.classList.remove("is-dragover");
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        handleFileImport(file, mode, textareaEl, statusEl, inputEl);
      });
    }

    bindDropzone(
      dom.studentsDropzone,
      dom.inputStudentsFile,
      dom.btnUploadStudents,
      "students",
      dom.bulkStudentsInput,
      dom.importStudentsStatus
    );
    bindDropzone(
      dom.questionsDropzone,
      dom.inputQuestionsFile,
      dom.btnUploadQuestions,
      "questions",
      dom.bulkQuestionsInput,
      dom.importQuestionsStatus
    );

    if (dom.btnDownloadSampleCsv) {
      dom.btnDownloadSampleCsv.addEventListener("click", () => {
        const csvLines = ["STT,Họ và tên"].concat(
          Storage.DEFAULT_STUDENTS.map((name, idx) => `${idx + 1},"${name}"`)
        );
        const blob = new Blob([`\uFEFF${csvLines.join("\r\n")}`], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "mau-danh-sach-lop.csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    function handleClassSwitch(classId) {
      if (isRunning) {
        populateClassSelects();
        return;
      }
      if (!Storage.switchClass(state, classId)) return;
      persist();
      renderAll();
      renderSettingsModalData();
    }

    if (dom.selectActiveClass) {
      dom.selectActiveClass.addEventListener("change", () => {
        handleClassSwitch(dom.selectActiveClass.value);
      });
    }

    if (dom.settingsSelectClass) {
      dom.settingsSelectClass.addEventListener("change", () => {
        handleClassSwitch(dom.settingsSelectClass.value);
      });
    }

    if (dom.btnRenameClass) {
      dom.btnRenameClass.addEventListener("click", () => {
        const nextName = dom.inputClassName ? dom.inputClassName.value.trim() : "";
        if (!nextName) {
          alert("Vui lòng nhập tên lớp!");
          return;
        }
        if (Storage.renameActiveClass(state, nextName)) {
          persist();
          renderSettingsModalData();
          renderControls();
        }
      });
    }

    if (dom.btnAddClass) {
      dom.btnAddClass.addEventListener("click", () => {
        const suggested = `Lớp ${state.classes.length + 1}`;
        const created = Storage.addClass(state, suggested);
        persist();
        renderAll();
        renderSettingsModalData();
        if (dom.inputClassName) {
          dom.inputClassName.value = created.name;
          dom.inputClassName.focus();
          dom.inputClassName.select();
        }
      });
    }

    dom.btnSampleStudents.addEventListener("click", () => {
      state.students = Storage.getPresetStudentsForClass(state.activeClassId);
      persist();
      renderSettingsModalData();
      renderAll();
    });

    dom.btnCheckAll.addEventListener("click", () => {
      state.students.forEach((s) => {
        s.present = true;
      });
      persist();
      renderSettingsModalData();
      renderAll();
    });

    dom.btnUncheckAll.addEventListener("click", () => {
      state.students.forEach((s) => {
        s.present = false;
      });
      persist();
      renderSettingsModalData();
      renderAll();
    });

    dom.btnSaveQuestions.addEventListener("click", () => {
      state.questions = Import.parseInputText(dom.bulkQuestionsInput.value, "questions");
      persist();
      alert(`Đã lưu ${state.questions.length} câu hỏi / thử thách!`);
    });

    dom.btnSampleQuestions.addEventListener("click", () => {
      state.questions = Storage.DEFAULT_QUESTIONS.slice();
      persist();
      renderSettingsModalData();
    });

    dom.selectSpeed.addEventListener("change", () => {
      state.settings.speed = dom.selectSpeed.value;
      persist();
    });

    dom.btnClearHistory.addEventListener("click", () => {
      state.history = [];
      persist();
      renderSettingsModalData();
    });

    global.addEventListener("keydown", (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      if (activeTag === "TEXTAREA" || activeTag === "INPUT" || activeTag === "SELECT") return;

      if (e.code === "Escape") {
        if (!dom.resultModal.classList.contains("hidden")) closeResultModal();
        if (!dom.settingsModal.classList.contains("hidden")) dom.settingsModal.classList.add("hidden");
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!dom.resultModal.classList.contains("hidden")) {
          closeResultModal();
          return;
        }
        if (dom.settingsModal.classList.contains("hidden")) {
          startRound();
        }
      }

      if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    });

    global.addEventListener("resize", () => {
      if (!isRunning) renderArena();
    });
  }

  function init() {
    bindEvents();
    renderAll();
    startRecessChatter();
  }

  init();
})(window);
