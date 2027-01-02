
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const canvas = $("c");
  const viewport = $("boardViewport");
  if (!canvas || !viewport) return;

  const ctx = canvas.getContext("2d");
  const STORE = "nsg-academy-v1";

  const maps = {
    b: { name: "Bermuda", land: "#526d52", water: "#173f59", seed: 2 },
    k: { name: "Kalahari", land: "#a77a4b", water: "#24485b", seed: 4 },
    p: { name: "Purgatory", land: "#587d55", water: "#23566a", seed: 6 },
    s: { name: "Solara", land: "#68815b", water: "#1d5261", seed: 8 },
    n: { name: "NeXTerra", land: "#557b75", water: "#174653", seed: 10 }
  };

  let mapKey = $("mp").value || "b";
  let activeTool = "select";
  let zoom = 1, panX = 0, panY = 0;
  let drawing = false, start = null, current = null;
  let undoStack = [], redoStack = [];
  let layers = [{ name: "Main Plan", visible: true, items: [] }];
  let activeLayer = 0;

  const saveKey = () => STORE + "-board-" + mapKey;
  const activeItems = () => layers[activeLayer].items;

  function message(text) {
    if ($("msg")) $("msg").textContent = text;
  }

  function saveState() {
    try {
      localStorage.setItem(saveKey(), JSON.stringify({
        layers, activeLayer
      }));
    } catch (_) {
      message("Save nahi ho paya. Browser storage check karein.");
    }
  }

  function loadState() {
    try {
      const data = JSON.parse(localStorage.getItem(saveKey()) || "null");
      if (data && Array.isArray(data.layers) && data.layers.length) {
        layers = data.layers;
        activeLayer = Math.min(data.activeLayer || 0, layers.length - 1);
      } else {
        layers = [{ name: "Main Plan", visible: true, items: [] }];
        activeLayer = 0;
      }
    } catch (_) {
      layers = [{ name: "Main Plan", visible: true, items: [] }];
      activeLayer = 0;
    }
    updateLayerSelect();
  }

  function snapshot() {
    undoStack.push(JSON.stringify(layers));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
  }

  function restore(data) {
    try {
      layers = JSON.parse(data);
      activeLayer = Math.min(activeLayer, layers.length - 1);
      updateLayerSelect();
      render();
      saveState();
    } catch (_) {}
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(layers));
    restore(undoStack.pop());
    message("Undo complete");
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(layers));
    restore(redoStack.pop());
    message("Redo complete");
  }

  function updateLayerSelect() {
    const select = $("layer");
    if (!select) return;
    select.innerHTML = "";
    layers.forEach((layer, i) => {
      const option = document.createElement("option");
      option.value = i;
      option.textContent = layer.name + (layer.visible ? "" : " (Hidden)");
      select.appendChild(option);
    });
    select.value = activeLayer;
  }

  function terrain(seed, color, count, radius) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const x = 150 + ((i * 173 + seed * 91) % 900);
      const y = 130 + ((i * 257 + seed * 57) % 940);
      ctx.beginPath();
      ctx.ellipse(x, y, radius + (i % 4) * 15, radius * .65 + (i % 3) * 12,
        (i % 8) * .3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBase() {
    const m = maps[mapKey] || maps.b;
    ctx.fillStyle = m.water;
    ctx.fillRect(0, 0, 1200, 1200);

    // Decorative water depth contours
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = "rgba(140,210,220,.10)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(600, 600, 190 + i * 47, 250 + i * 43, i * .12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Schematic island silhouette (not an official in-game map image)
    ctx.fillStyle = m.land;
    ctx.beginPath();
    ctx.moveTo(210, 280);
    ctx.lineTo(350, 150);
    ctx.lineTo(550, 190);
    ctx.lineTo(720, 130);
    ctx.lineTo(930, 260);
    ctx.lineTo(1050, 450);
    ctx.lineTo(980, 650);
    ctx.lineTo(1030, 830);
    ctx.lineTo(850, 1030);
    ctx.lineTo(650, 1080);
    ctx.lineTo(460, 1010);
    ctx.lineTo(260, 920);
    ctx.lineTo(140, 700);
    ctx.lineTo(170, 470);
    ctx.closePath();
    ctx.fill();

    terrain(m.seed, "rgba(30,65,45,.35)", 35, 42);
    terrain(m.seed + 3, "rgba(210,190,120,.20)", 18, 27);

    // Roads and waterways
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(226,211,164,.65)";
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(260, 800);
    ctx.bezierCurveTo(390, 620, 420, 380, 650, 390);
    ctx.bezierCurveTo(830, 390, 790, 700, 970, 830);
    ctx.stroke();

    ctx.strokeStyle = "rgba(35,105,139,.8)";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(350, 220);
    ctx.bezierCurveTo(470, 400, 300, 650, 470, 960);
    ctx.stroke();

    // Grid
    ctx.strokeStyle = "rgba(255,255,255,.13)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 1200; i += 100) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1200); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1200, i); ctx.stroke();
    }

    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.font = "bold 28px Arial";
    ctx.fillText(m.name.toUpperCase() + " / STRATEGY BOARD", 35, 55);
    ctx.font = "18px Arial";
    ctx.fillText("SCHEMATIC WORKSPACE • NOT AN OFFICIAL MAP", 35, 85);
  }

  function drawItem(item) {
    ctx.save();
    ctx.strokeStyle = item.color || "#ff781c";
    ctx.fillStyle = item.color || "#ff781c";
    ctx.lineWidth = item.width || 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const { x, y, x2, y2 } = item;
    if (item.type === "text") {
      ctx.font = "bold 30px Arial";
      ctx.fillText(item.text || "Note", x, y);
    } else if (item.type === "marker") {
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#07111b";
      ctx.font = "bold 19px Arial";
      ctx.textAlign = "center";
      ctx.fillText(item.text || "!", x, y + 7);
    } else if (item.type === "line" || item.type === "arrow" || item.type === "path") {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      if (item.type === "arrow") {
        const angle = Math.atan2(y2 - y, x2 - x);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - 25 * Math.cos(angle - .5), y2 - 25 * Math.sin(angle - .5));
        ctx.lineTo(x2 - 25 * Math.cos(angle + .5), y2 - 25 * Math.sin(angle + .5));
        ctx.closePath(); ctx.fill();
      }
    } else if (item.type === "rect") {
      ctx.strokeRect(x, y, x2 - x, y2 - y);
    } else if (item.type === "circle") {
      ctx.beginPath();
      ctx.ellipse((x + x2) / 2, (y + y2) / 2,
        Math.abs(x2 - x) / 2, Math.abs(y2 - y) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.type === "pencil") {
      ctx.beginPath(); ctx.moveTo(x, y);
      (item.points || []).forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }
    ctx.restore();
  }

  function render(preview) {
    ctx.clearRect(0, 0, 1200, 1200);
    drawBase();
    layers.forEach(layer => {
      if (!layer.visible) return;
      layer.items.forEach(drawItem);
    });
    if (preview) drawItem(preview);
  }

  function applyView() {
    canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    if ($("zoomLabel")) $("zoomLabel").textContent = Math.round(zoom * 100) + "%";
  }

  function fitView() {
    zoom = 1; panX = 0; panY = 0;
    applyView();
  }

  function pointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1200, (e.clientX - rect.left) * 1200 / rect.width)),
      y: Math.max(0, Math.min(1200, (e.clientY - rect.top) * 1200 / rect.height))
    };
  }

  function getToolButtons() {
    const tools = $("tools");
    if (!tools) return;
    if (!tools.querySelector("[data-tool]")) {
      [
        ["select", "Select / Pan"], ["marker", "Marker"], ["text", "Text"],
        ["pencil", "Pencil"], ["arrow", "Arrow"], ["line", "Line"],
        ["path", "Path"], ["circle", "Circle"], ["rect", "Rectangle"],
        ["eraser", "Eraser"]
      ].forEach(([tool, label]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.tool = tool;
        btn.textContent = label;
        tools.appendChild(btn);
      });
    }
    tools.querySelectorAll("[data-tool]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTool = btn.dataset.tool;
        tools.querySelectorAll("[data-tool]").forEach(b =>
          b.setAttribute("aria-pressed", String(b === btn)));
        message("Selected: " + activeTool);
      });
    });
    const first = tools.querySelector('[data-tool="select"]');
    if (first) first.setAttribute("aria-pressed", "true");
  }

  canvas.addEventListener("pointerdown", e => {
    if (activeTool === "select") return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    start = pointFromEvent(e);
    current = start;
    if (activeTool === "pencil" || activeTool === "path") {
      current = { ...start, points: [{ ...start }] };
    }
  });

  canvas.addEventListener("pointermove", e => {
    if (!drawing || !start) return;
    current = pointFromEvent(e);
    if (activeTool === "pencil" || activeTool === "path") {
      current.points.push({ ...current });
    }
    const type = activeTool === "eraser" ? "eraser" : activeTool;
    if (type === "eraser") {
      render();
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(current.x, current.y, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return;
    }
    render({
      type, x: start.x, y: start.y,
      x2: current.x, y2: current.y,
      points: current.points,
      color: $("col")?.value || "#ff781c",
      text: $("txt")?.value || ""
    });
  });

  function finishDrawing() {
    if (!drawing || !start || !current) return;
    drawing = false;
    const type = activeTool;
    if (type === "eraser") {
      snapshot();
      const p = current;
      activeItems().forEach((item, i) => {
        if (Math.hypot((item.x || 0) - p.x, (item.y || 0) - p.y) < 50) {
          activeItems()[i] = null;
        }
      });
      layers[activeLayer].items = activeItems().filter(Boolean);
    } else if (type === "text" || type === "marker") {
      const text = $("txt")?.value.trim() || (type === "marker" ? "!" : "");
      if (type === "text" && !text) {
        message("Text box mein pehle note likho.");
        start = current = null;
        return;
      }
      snapshot();
      activeItems().push({
        type, x: start.x, y: start.y,
        text, color: $("col")?.value || "#ff781c"
      });
    } else {
      snapshot();
      activeItems().push({
        type, x: start.x, y: start.y,
        x2: current.x, y2: current.y,
        points: current.points || [],
        color: $("col")?.value || "#ff781c"
      });
    }
    start = current = null;
    render();
    saveState();
    message("Board updated and saved.");
  }

  canvas.addEventListener("pointerup", finishDrawing);
  canvas.addEventListener("pointercancel", finishDrawing);

  // Select tool: one-finger drag pans the board, not draws on it.
  let panning = false, panStart = null;
  canvas.addEventListener("pointerdown", e => {
    if (activeTool !== "select") return;
    panning = true;
    panStart = { x: e.clientX - panX, y: e.clientY - panY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!panning || !panStart) return;
    panX = e.clientX - panStart.x;
    panY = e.clientY - panStart.y;
    applyView();
  });
  ["pointerup", "pointercancel"].forEach(evt => canvas.addEventListener(evt, () => {
    panning = false; panStart = null;
  }));

  $("mp")?.addEventListener("change", () => {
    mapKey = $("mp").value;
    loadState();
    fitView();
    render();
    message(maps[mapKey]?.name + " selected.");
  });

  $("layer")?.addEventListener("change", () => {
    activeLayer = Number($("layer").value) || 0;
    render();
  });

  $("addLayer")?.addEventListener("click", () => {
    snapshot();
    layers.push({ name: "Layer " + (layers.length + 1), visible: true, items: [] });
    activeLayer = layers.length - 1;
    updateLayerSelect();
    saveState();
    render();
    message("New layer added.");
  });

  $("toggleLayer")?.addEventListener("click", () => {
    layers[activeLayer].visible = !layers[activeLayer].visible;
    updateLayerSelect();
    render();
    saveState();
    message(layers[activeLayer].visible ? "Layer visible" : "Layer hidden");
  });

  $("undo")?.addEventListener("click", undo);
  $("redo")?.addEventListener("click", redo);

  $("clear")?.addEventListener("click", () => {
    if (!confirm("Is layer ka drawing clear karein?")) return;
    snapshot();
    layers[activeLayer].items = [];
    render(); saveState();
    message("Current layer cleared.");
  });

  $("save")?.addEventListener("click", () => {
    saveState();
    message("Board browser mein save ho gaya.");
  });

  $("export")?.addEventListener("click", () => {
    try {
      render();
      const link = document.createElement("a");
      link.download = "NSG-" + maps[mapKey].name + "-strategy.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      message("PNG export ready.");
    } catch (_) {
      message("PNG export failed. Browser canvas restriction ho sakti hai.");
    }
  });

  $("zoomIn")?.addEventListener("click", () => {
    zoom = Math.min(2.5, zoom + .15); applyView();
  });
  $("zoomOut")?.addEventListener("click", () => {
    zoom = Math.max(.6, zoom - .15); applyView();
  });
  $("fit")?.addEventListener("click", fitView);

  // Notes
  const notes = $("notes");
  if (notes) {
    notes.value = localStorage.getItem(STORE + "-notes") || "";
    notes.addEventListener("input", () =>
      localStorage.setItem(STORE + "-notes", notes.value));
  }

  // Squad planner
  const plannerIds = ["mainDrop", "backupDrop", "igl", "entry", "secondary", "sniper", "support"];
  const plannerKey = STORE + "-planner";
  try {
    const saved = JSON.parse(localStorage.getItem(plannerKey) || "{}");
    plannerIds.forEach(id => {
      if ($(id) && saved[id] !== undefined) $(id).value = saved[id];
    });
  } catch (_) {}

  $("savePlanner")?.addEventListener("click", () => {
    const data = {};
    plannerIds.forEach(id => data[id] = $(id)?.value || "");
    localStorage.setItem(plannerKey, JSON.stringify(data));
    message("Squad planner saved.");
  });

  // Checklist
  const checklistKey = STORE + "-checklist";
  let checklist = {};
  try { checklist = JSON.parse(localStorage.getItem(checklistKey) || "{}"); } catch (_) {}
  document.querySelectorAll("#checklist input[type=checkbox]").forEach((box, i) => {
    box.checked = !!checklist[i];
    box.addEventListener("change", () => {
      checklist[i] = box.checked;
      localStorage.setItem(checklistKey, JSON.stringify(checklist));
    });
  });

  // Academy learning progress
  const taskKey = STORE + "-tasks";
  let tasks = {};
  try { tasks = JSON.parse(localStorage.getItem(taskKey) || "{}"); } catch (_) {}
  const taskBoxes = [...document.querySelectorAll("[data-task]")];

  function updateProgress() {
    const done = taskBoxes.filter(box => box.checked).length;
    const total = taskBoxes.length || 1;
    if ($("academyProgress")) {
      $("academyProgress").textContent =
        `Progress: ${done}/${taskBoxes.length} lessons complete (${Math.round(done / total * 100)}%)`;
    }
  }

  taskBoxes.forEach(box => {
    const key = box.dataset.task;
    box.checked = !!tasks[key];
    box.addEventListener("change", () => {
      tasks[key] = box.checked;
      localStorage.setItem(taskKey, JSON.stringify(tasks));
      updateProgress();
    });
  });
  updateProgress();

  // Match review
  const reviewIds = ["reviewMap", "result", "reviewNote"];
  const reviewKey = STORE + "-review";
  try {
    const review = JSON.parse(localStorage.getItem(reviewKey) || "{}");
    reviewIds.forEach(id => {
      if ($(id) && review[id] !== undefined) $(id).value = review[id];
    });
  } catch (_) {}

  $("saveReview")?.addEventListener("click", () => {
    const review = {};
    reviewIds.forEach(id => review[id] = $(id)?.value || "");
    localStorage.setItem(reviewKey, JSON.stringify(review));
    message("Match review saved.");
  });

  getToolButtons();
  loadState();
  fitView();
  render();
  message("NSG Academy ready.");
})();
