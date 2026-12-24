# Makes the underground lake's rocks: make.ps1 [-Faces 420000]. From Windows; Blender is a Windows program, the project lives in WSL. Leaves src/lake/rocks.bin.gz. In three parts side by side, under a minute.
param([int]$Faces = 420000)
$ErrorActionPreference = "Stop"
$blender = if ($env:BLENDER) { $env:BLENDER } else { "$HOME\postcard-blender\blender-5.3.1-windows-x64\blender.exe" }
$work = Join-Path $PSScriptRoot "..\..\shots\lake"; New-Item -ItemType Directory -Force $work | Out-Null; $work = (Resolve-Path $work).ProviderPath; $py = Join-Path $PSScriptRoot "rocks.py"; $tmp = Join-Path $env:TEMP "lake-rocks"
$jobs = 0..2 | ForEach-Object { Start-Process $blender -ArgumentList "-b --factory-startup --python-exit-code 1 --python `"$py`" -- `"$work`" $Faces $_ 3" -PassThru -NoNewWindow -RedirectStandardOutput "$tmp-$_.txt" -RedirectStandardError "$tmp-$_.err" }
$jobs | ForEach-Object { $null = $_.Handle; $_.WaitForExit() }; 0..2 | ForEach-Object { Get-Content "$tmp-$_.txt", "$tmp-$_.err" | Where-Object { $_ -match "Error|Traceback|line \d+|^shape" } }
if ($jobs | Where-Object { $_.ExitCode }) { throw "rocks failed" }
wsl -d ubuntu -- bash -c "cd /home/pinback/booze-elroy-web/pluto && python3 scripts/lake/join.py shots/lake 3 && gzip -9 -n -c shots/lake/lake.bin > src/lake/rocks.bin.gz && ls -l src/lake/rocks.bin.gz"
