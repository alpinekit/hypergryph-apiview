[CmdletBinding()]
param([string]$RepoPath, [string]$Message = 'chore: publish v0.2.4 without local build requirements')
$ErrorActionPreference = 'Stop'
$source = $PSScriptRoot
$remote = 'https://github.com/alpinekit/hypergryph-apiview.git'
$locationPushed = $false
function Invoke-Git {
    param([string[]]$Arguments)
    & git @Arguments
    if ($LASTEXITCODE -ne 0) { throw "git $($Arguments[0]) failed (exit $LASTEXITCODE)." }
}
try {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git for Windows is required. Install Git and reopen this script.' }
    $files = @(Get-Content -LiteralPath (Join-Path $source 'release-files.txt') | Where-Object { $_.Trim() -ne '' })
    foreach ($file in $files) {
        if ($file -notmatch '^[a-zA-Z0-9_.\-/]+$' -or $file -match '(^|/)\.\.(/|$)' -or $file -match '(^|/)\.git(/|$)' -or $file.StartsWith('/')) { throw "Unsafe release path: $file" }
        if (-not (Test-Path -LiteralPath (Join-Path $source $file) -PathType Leaf)) { throw "Release file missing: $file" }
    }
    if (-not $RepoPath) {
        if (Test-Path -LiteralPath (Join-Path $source '.git')) { $RepoPath = $source }
        else { $RepoPath = Join-Path (Split-Path -Parent $source) 'hypergryph-apiview-repo' }
    }
    $RepoPath = [IO.Path]::GetFullPath($RepoPath)
    $same = [string]::Equals([IO.Path]::GetFullPath($source), $RepoPath, [StringComparison]::OrdinalIgnoreCase)
    if (-not (Test-Path -LiteralPath $RepoPath)) { Invoke-Git @('clone','--branch','main',$remote,$RepoPath) }
    if (-not (Test-Path -LiteralPath (Join-Path $RepoPath '.git'))) { throw "Target is not a Git repository: $RepoPath" }
    Push-Location -LiteralPath $RepoPath; $locationPushed = $true
    $origin = & git remote get-url origin
    if ($LASTEXITCODE -ne 0 -or $origin -notmatch '^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)alpinekit/hypergryph-apiview(\.git)?/?$') { throw 'Unexpected origin. No files changed.' }
    $branch = & git branch --show-current
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') { throw 'Switch to main before submitting.' }
    & git diff --cached --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Existing staged changes detected. Commit or unstage them first.' }
    if (-not $same) {
        $dirty = & git status --porcelain
        if ($LASTEXITCODE -ne 0 -or $dirty) { throw 'Target repository has uncommitted changes. Preserve them before updating.' }
    }
    Invoke-Git @('fetch','origin','main')
    if (-not $same) {
        Invoke-Git @('merge','--ff-only','origin/main')
        foreach ($file in $files) {
            $destination = Join-Path $RepoPath $file
            New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
            Copy-Item -LiteralPath (Join-Path $source $file) -Destination $destination -Force
        }
    } else {
        & git merge-base --is-ancestor origin/main HEAD
        if ($LASTEXITCODE -ne 0) { throw 'Remote main has new commits. Integrate them before submitting; no force push will be used.' }
    }
    Write-Host '[1/2] Stage release files and commit (no local tests or build)'
    Invoke-Git (@('add','--') + $files)
    & git diff --cached --quiet
    $diffResult = $LASTEXITCODE
    if ($diffResult -eq 1) { Invoke-Git @('commit','-m',$Message) }
    elseif ($diffResult -ne 0) { throw 'Could not inspect staged changes.' }
    else { Write-Host 'No release changes to commit.' }
    Write-Host '[2/2] Push main'
    Invoke-Git @('push','origin','main')
    Write-Host 'Push succeeded. GitHub Actions will build and deploy.'
    Write-Host 'https://github.com/alpinekit/hypergryph-apiview/actions'
    Write-Host 'https://alpinekit.github.io/hypergryph-apiview/'
    exit 0
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host 'No force push. If a local commit already exists, it is preserved.'
    exit 1
} finally {
    if ($locationPushed) { Pop-Location }
}
