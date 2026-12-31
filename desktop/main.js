const { app, Tray, Menu, dialog, shell, nativeImage, BrowserWindow, globalShortcut, ipcMain, desktopCapturer, screen } = require("electron");
const { runTask } = require("./agent");
const elements = require("./elements");
const perform = require("./input");
const { execFile } = require("child_process");
const fs = require("fs"), path = require("path");
const { WebSocketServer } = require("ws");
const { createHandler } = require("./core");
let tray, on = true;
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  const saved = path.join(app.getPath("userData"), "paired.json");
  let list = []; try { list = JSON.parse(fs.readFileSync(saved, "utf8")); } catch {}
  const tokens = new Set(list);
  const add = tokens.add.bind(tokens);
  tokens.add = (t) => { add(t); fs.writeFileSync(saved, JSON.stringify([...tokens])); return tokens; };
  const log = (t) => fs.appendFileSync(path.join(app.getPath("userData"), "actions.log"), new Date().toISOString() + " " + t + "\n");
  const show = (c) => dialog.showMessageBox({ message: "Pairing code: " + c });
  const handle = createHandler({
    tokens, enabled: () => on, log, showCode: show,
    confirm: async (message) => (await dialog.showMessageBox({ type: "question", message, buttons: ["Cancel", "Allow"], defaultId: 0, cancelId: 0 })).response === 1,
    execute: (p) => p.kind === "url" ? shell.openExternal(p.target) : new Promise((ok, no) => { const c = execFile(p.target); c.once("spawn", ok); c.once("error", no); })
  });
  new WebSocketServer({ host: "127.0.0.1", port: 47615, maxPayload: 4096 }).on("connection", (ws, req) => {
    ws.on("error", () => {});
    ws.on("message", async (data) => {
      let msg; try { msg = JSON.parse(data); } catch { return ws.close(); }
      ws.send(JSON.stringify(await handle(req.headers.origin, msg)));
    });
  });
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "icon.png")).resize({ width: 16 }));
  tray.setToolTip("Zyntra Desktop");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open Zyntra (Ctrl+Alt+Z)", click: () => tray.emit("click") },
    { label: "Desktop control on", type: "checkbox", checked: true, click: (i) => { on = i.checked; } },
    { label: "Show pairing code", click: () => show(handle.code()) },
    { label: "Start with Windows", type: "checkbox", checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { label: "Quit", click: () => app.quit() }
  ]));
  // ===== ZYNTRA SCREEN CONTROL START =====
  const SITE = "https://zyntra-ai-psi.vercel.app";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let panel, running = false, stop = false;
  const notes = [];
  const open = () => {
    if (panel && !panel.isDestroyed()) { panel.show(); return panel.focus(); }
    panel = new BrowserWindow({ width: 440, height: 240, alwaysOnTop: true, autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, "preload.js") } });
    panel.loadFile("panel.html");
  };
  const say = (t) => { if (panel && !panel.isDestroyed()) { panel.showInactive(); panel.webContents.send("say", t); } };
  globalShortcut.register("Control+Alt+Z", open);
  globalShortcut.register("Control+Alt+S", () => { stop = true; say("Stopped"); });
  ipcMain.on("stop", () => { stop = true; });
  ipcMain.handle("voice", async (_e, buf, type) => {
    try { const r = await fetch(SITE + "/api/transcribe", { method: "POST", headers: { "Content-Type": type }, body: Buffer.from(buf) }); return (await r.json()).text || ""; } catch { return ""; }
  });
  ipcMain.handle("run", async (_e, task, guide) => {
    if (!on) return say("Desktop control is switched off");
    if (/^\s*stop\b/i.test(task)) { stop = true; return say("Stopped"); }
    if (running) { notes.push(String(task).slice(0, 200)); return say("Got it, I'll change that."); }
    running = true; stop = false; notes.length = 0;
    try {
      await runTask(String(task).slice(0, 500), !!guide, {
        stopped: () => stop || !on, say,
        notes: () => notes.splice(0),
        look: async (needImage) => {
          if (panel && !panel.isDestroyed()) panel.hide();
          await wait(400);
          if (!needImage) { const seen = await elements(); if (seen.elements.length >= 5) return seen; }
          const src = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: 1280, height: 1280 } });
          const main = src.find((s) => s.display_id === String(screen.getPrimaryDisplay().id)) || src[0];
          return { image: "data:image/jpeg;base64," + main.thumbnail.toJPEG(70).toString("base64") };
        },
        ask: async (body) => {
          const r = await fetch(SITE + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ screen: body }) });
          const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.step;
        },
        approve: async (s) => {
          const detail = s.action === "type" ? "Type: " + s.text : s.action === "key" ? "Press: " + s.key : s.action + ("x" in s ? " (mouse moved there)" : "");
          if ("x" in s) await perform({ action: "move", x: s.x, y: s.y });
          const r = await dialog.showMessageBox({ type: "question", message: s.say || detail, detail, buttons: ["Stop", "Allow", "Allow clicks for this task"], defaultId: 0, cancelId: 0 });
          await wait(500);
          return ["stop", "allow", "all"][r.response];
        },
        point: (s) => perform({ action: "move", x: s.x, y: s.y }),
        perform: async (s) => { log("SCREEN " + s.action); if (panel && !panel.isDestroyed()) panel.hide(); await wait(200); await perform(s); await wait(1200); }
      });
    } catch (e) { say(e.message || "Something went wrong"); }
    finally { running = false; }
  });
  tray.on("click", open);
  app.on("second-instance", open);
  // ===== ZYNTRA SCREEN CONTROL END =====
  show(handle.code());
});
app.on("window-all-closed", () => {});
