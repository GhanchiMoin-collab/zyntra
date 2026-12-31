const { execFile } = require("child_process");
// Lists the buttons, boxes and links of the window in front (Windows UI Automation). Password boxes are left out.
const SCRIPT = `
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms
Add-Type -Name W -Namespace Z -MemberDefinition '[DllImport("user32.dll")]public static extern System.IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();'
[void][Z.W]::SetProcessDPIAware()
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$win = [System.Windows.Automation.AutomationElement]::FromHandle([Z.W]::GetForegroundWindow())
$list = @()
foreach ($e in $win.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)) {
  if ($list.Count -ge 80) { break }
  try {
    $c = $e.Current; $type = $c.ControlType.ProgrammaticName -replace 'ControlType.',''
    if ($c.IsOffscreen -or $c.IsPassword -or -not $c.Name -or $type -notmatch 'Button|Edit|Hyperlink|MenuItem|TabItem|ListItem|CheckBox|RadioButton|ComboBox|TreeItem') { continue }
    $r = $c.BoundingRectangle
    $x = [int](($r.X + $r.Width / 2) * 1000 / $b.Width); $y = [int](($r.Y + $r.Height / 2) * 1000 / $b.Height)
    if ($x -lt 0 -or $x -gt 1000 -or $y -lt 0 -or $y -gt 1000) { continue }
    $list += @{ id = $list.Count; type = $type; name = $c.Name.Substring(0, [Math]::Min(60, $c.Name.Length)); x = $x; y = $y }
  } catch {}
}
@{ window = $win.Current.Name; elements = $list } | ConvertTo-Json -Depth 3 -Compress`;
module.exports = () => new Promise((ok) => execFile("powershell.exe",
  ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(SCRIPT, "utf16le").toString("base64")],
  { windowsHide: true, timeout: 10000, maxBuffer: 1e6 }, (e, out) => {
    try { const j = JSON.parse(out); ok({ window: String(j.window || ""), elements: [].concat(j.elements || []) }); } catch { ok({ window: "", elements: [] }); }
  }));
