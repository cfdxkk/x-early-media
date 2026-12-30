# Build the 0.4 series package from the runtime file allowlist.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$src=Join-Path $root 'extension'
$out=Join-Path $root 'dist'
$manifest=Get-Content -LiteralPath (Join-Path $src 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($manifest.manifest_version -ne 3 -or $manifest.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Unexpected manifest' }
if ($manifest.permissions -or $manifest.optional_permissions -or $manifest.host_permissions -or $manifest.key) {throw 'Review new permissions or key before packaging'}
$names=@('manifest.json','content.js','core.js','results.js','toolbar.js','guide.html','icons/16.png','icons/32.png','icons/48.png','icons/128.png')
$files=@(Get-ChildItem -LiteralPath $src -Force -Recurse -File)
if (@($files | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count -or
    @((Compare-Object $names @($files | ForEach-Object {$_.FullName.Substring($src.Length+1).Replace('\','/')}))).Count) {
  throw 'Unexpected extension file(s). Review package allowlist.'
}
$names+='LICENSE'
function Get-ReleaseFilePath($entry) {
  if ($entry -eq 'LICENSE') {return (Join-Path $root 'LICENSE')}
  return (Join-Path $src $entry)
}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (!(Test-Path -LiteralPath $out)) {New-Item -ItemType Directory -Path $out | Out-Null}
$zip=Join-Path $out ('x-early-media-'+$manifest.version+'.zip')
$buffer=[IO.MemoryStream]::new()
$pack=[IO.Compression.ZipArchive]::new($buffer,[IO.Compression.ZipArchiveMode]::Create,$true)
try {
  foreach ($name in $names) {
    $item=$pack.CreateEntry($name,[IO.Compression.CompressionLevel]::Optimal)
    $item.LastWriteTime=[DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
    $bytes=[IO.File]::ReadAllBytes((Get-ReleaseFilePath $name))
    $stream=$item.Open()
    try {$stream.Write($bytes,0,$bytes.Length)} finally {$stream.Dispose()}
  }
} finally {$pack.Dispose()}
$buffer.Position=0
$built=(Get-FileHash -InputStream $buffer -Algorithm SHA256).Hash
if (Test-Path -LiteralPath $zip) {
  if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $built) {throw 'Existing release differs. Preserve the old package and review the version.'}
} else {
  $file=[IO.File]::Open($zip,[IO.FileMode]::CreateNew)
  try {$buffer.WriteTo($file)} finally {$file.Dispose()}
}
$buffer.Dispose()
$check=[IO.Compression.ZipFile]::OpenRead($zip)
try {
  if ($check.Entries.Count -ne $names.Count) {throw 'Wrong file count'}
  foreach ($name in $names) {
    $stream=$check.GetEntry($name).Open()
    try {$packedHash=(Get-FileHash -InputStream $stream -Algorithm SHA256).Hash} finally {$stream.Dispose()}
    if ($packedHash -ne (Get-FileHash -LiteralPath (Get-ReleaseFilePath $name) -Algorithm SHA256).Hash) {throw "Mismatch in $name"}
    Write-Output "Verified $name"
  }
} finally {$check.Dispose()}
Get-FileHash -LiteralPath $zip -Algorithm SHA256 | Format-List Hash,Path
