const { execFile } = require("child_process");
// The step travels in an environment variable, so AI text is never part of the script.
const SCRIPT = `
$s = $env:ZSTEP | ConvertFrom-Json
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Name U -Namespace Z -MemberDefinition '[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern void mouse_event(uint f,uint x,uint y,int d,int e);'
[void][Z.U]::SetProcessDPIAware()
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
if ($s.x -ne $null) { [void][Z.U]::SetCursorPos([int]($b.Width*$s.x/1000), [int]($b.Height*$s.y/1000)) }
function click($d,$u) { [Z.U]::mouse_event($d,0,0,0,0); [Z.U]::mouse_event($u,0,0,0,0) }
switch ($s.action) {
  "click" { click 2 4 }
  "double_click" { click 2 4; click 2 4 }
  "right_click" { click 8 16 }
  "scroll" { [Z.U]::mouse_event(0x800,0,0,[int]($s.amount*120),0) }
  "type" { [System.Windows.Forms.SendKeys]::SendWait(($s.text -replace '([+^%~(){}\\[\\]])','{$1}')) }
  "key" { $m=@{enter="{ENTER}";tab="{TAB}";escape="{ESC}";backspace="{BS}";up="{UP}";down="{DOWN}";left="{LEFT}";right="{RIGHT}";"ctrl+a"="^a";"ctrl+c"="^c";"ctrl+v"="^v";"ctrl+s"="^s";"ctrl+t"="^t";"ctrl+l"="^l"}; [System.Windows.Forms.SendKeys]::SendWait($m[$s.key]) }
}`;
module.exports = (step) => new Promise((ok, no) => execFile("powershell.exe",
  ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(SCRIPT, "utf16le").toString("base64")],
  { env: { ...process.env, ZSTEP: JSON.stringify(step) }, windowsHide: true, timeout: 15000 }, (e) => e ? no(e) : ok()));
