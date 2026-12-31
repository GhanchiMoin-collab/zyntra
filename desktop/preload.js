const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("zyntra", {
  run: (task, guide) => ipcRenderer.invoke("run", task, guide),
  voice: (buf, type) => ipcRenderer.invoke("voice", buf, type),
  stop: () => ipcRenderer.send("stop"),
  onSay: (f) => ipcRenderer.on("say", (_e, t) => f(t))
});
