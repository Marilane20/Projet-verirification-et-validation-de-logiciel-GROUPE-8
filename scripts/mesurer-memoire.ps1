param(
    [string]$ContainerName = 'bendskin-lot7-endurance',
    [string]$OutputPath = (Join-Path $PSScriptRoot '..\docs\lot7\memoire-endurance.csv'),
    [int]$IntervalSeconds = 30,
    [int]$DurationMinutes = 30,
    [double]$MaxSlopeMiBPerMinute = 0.5
)

if ($IntervalSeconds -le 0 -or $DurationMinutes -le 0) {
    throw 'IntervalSeconds et DurationMinutes doivent être strictement positifs.'
}
if (($DurationMinutes * 60) % $IntervalSeconds -ne 0) {
    throw 'La durée doit être divisible par l’intervalle pour obtenir un relevé final exact.'
}

$initialState = docker inspect --format '{{.State.Running}}|{{.RestartCount}}' $ContainerName
if ($LASTEXITCODE -ne 0) {
    throw "Impossible d’inspecter le conteneur $ContainerName."
}
$stateParts = $initialState -split '\|'
if ($stateParts[0] -ne 'true') {
    throw "Le conteneur $ContainerName n’est pas en cours d’exécution."
}
$restartCount = [int]$stateParts[1]

$resolvedOutputPath = [System.IO.Path]::GetFullPath($OutputPath)
$outputDirectory = Split-Path -Parent $resolvedOutputPath
if (-not (Test-Path $outputDirectory)) {
    New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
}
'sample,elapsed_seconds,utc_timestamp,rss_mib' | Set-Content -Path $resolvedOutputPath -Encoding UTF8

$sampleCount = [int](($DurationMinutes * 60) / $IntervalSeconds) + 1
$rssSamples = New-Object 'System.Collections.Generic.List[double]'
for ($sample = 0; $sample -lt $sampleCount; $sample++) {
    $currentState = docker inspect --format '{{.State.Running}}|{{.RestartCount}}' $ContainerName
    if ($LASTEXITCODE -ne 0) {
        throw "Impossible d’inspecter le conteneur $ContainerName au relevé $sample."
    }
    $currentParts = $currentState -split '\|'
    if ($currentParts[0] -ne 'true' -or [int]$currentParts[1] -ne $restartCount) {
        throw "Le processus applicatif s’est arrêté ou a redémarré au relevé $sample."
    }

    $processStatus = docker exec $ContainerName cat /proc/1/status
    if ($LASTEXITCODE -ne 0) {
        throw "Lecture de /proc/1/status impossible au relevé $sample."
    }
    $rssLine = $processStatus | Select-String '^VmRSS:\s+(\d+)\s+kB$' | Select-Object -First 1
    if (-not $rssLine) {
        throw "VmRSS absent de /proc/1/status au relevé $sample."
    }

    $rssMiB = [double]$rssLine.Matches[0].Groups[1].Value / 1024
    $rssSamples.Add($rssMiB)
    $elapsedSeconds = $sample * $IntervalSeconds
    $utcTimestamp = [DateTime]::UtcNow.ToString('o')
    ('{0},{1},{2},{3:F3}' -f $sample, $elapsedSeconds, $utcTimestamp, $rssMiB) |
        Add-Content -Path $resolvedOutputPath -Encoding UTF8
    Write-Output ('{0}/{1}: RSS={2:F3} MiB' -f ($sample + 1), $sampleCount, $rssMiB)

    if ($sample -lt ($sampleCount - 1)) {
        Start-Sleep -Seconds $IntervalSeconds
    }
}

$sumX = 0.0
$sumY = 0.0
for ($sample = 0; $sample -lt $sampleCount; $sample++) {
    $sumX += ($sample * $IntervalSeconds) / 60.0
    $sumY += $rssSamples[$sample]
}
$meanX = $sumX / $sampleCount
$meanY = $sumY / $sampleCount
$numerator = 0.0
$denominator = 0.0
for ($sample = 0; $sample -lt $sampleCount; $sample++) {
    $deltaX = (($sample * $IntervalSeconds) / 60.0) - $meanX
    $deltaY = $rssSamples[$sample] - $meanY
    $numerator += $deltaX * $deltaY
    $denominator += $deltaX * $deltaX
}
$slope = $numerator / $denominator
Write-Output ('Pente RSS: {0:F3} MiB/min; seuil: {1:F3} MiB/min.' -f $slope, $MaxSlopeMiBPerMinute)

if ($slope -gt $MaxSlopeMiBPerMinute) {
    throw "Critère d’endurance non respecté: pente RSS de $slope MiB/min."
}
Write-Output "Critère d’endurance respecté. CSV: $resolvedOutputPath"
