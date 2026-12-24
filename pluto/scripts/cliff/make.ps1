# Makes the beach's cliff: make.ps1 [-Size 4096] [-Faces 170000] [-Only rock|cliff|cove|water|far]   (README.md here). From Windows; Blender is a Windows program, the project lives in WSL.
param([int]$Size = 4096, [int]$Faces = 170000, [string]$Only = "")
$ErrorActionPreference = "Stop"
$blender = if ($env:BLENDER) { $env:BLENDER } else { "$HOME\postcard-blender\blender-5.3.1-windows-x64\blender.exe" }
$here = $PSScriptRoot; $work = Join-Path $here "..\..\shots\cliff"; New-Item -ItemType Directory -Force $work | Out-Null; $work = (Resolve-Path $work).ProviderPath
function Invoke-Sculpt($name, $arg) { & $blender -b --factory-startup --python-exit-code 1 --python (Join-Path $here "$name.py") -- $work $arg | Where-Object { $_ -match "Error|Traceback|line \d+|^(shape|beds|height|shade|color|stretch|faces|shelf|fall|water|corners)" }; if ($LASTEXITCODE) { throw "$name failed" } }
if (-not $Only -or $Only -eq "rock") { Invoke-Sculpt "rock" $Size }
if (-not $Only -or $Only -eq "cliff") { Invoke-Sculpt "cliff" $Faces }
if (-not $Only -or $Only -eq "cove") { Invoke-Sculpt "cove" 60000 }
if (-not $Only -or $Only -eq "far") { Invoke-Sculpt "far" 90000 }
if (-not $Only -or $Only -eq "water") { Invoke-Sculpt "water" 1024 }
wsl -d ubuntu -- bash /home/pinback/booze-elroy-web/pluto/scripts/cliff/pack.sh
