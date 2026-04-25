param(
  [int]$Port = 8100
)

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $Root "data"
$UploadsDir = Join-Path $Root "studio\media\uploads"
$GalleryPath = Join-Path $DataDir "gallery.json"
$AccountsPath = Join-Path $DataDir "accounts.json"
$OrdersPath = Join-Path $DataDir "orders.json"
$Utf8NoBom = [System.Text.UTF8Encoding]::new($false)

function Ensure-StoreFile {
  param(
    [string]$Path,
    [string]$DefaultValue
  )

  if (-not (Test-Path -LiteralPath $DataDir)) {
    New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
  }

  if (-not (Test-Path -LiteralPath $Path)) {
    [System.IO.File]::WriteAllText($Path, $DefaultValue, $Utf8NoBom)
  }
}

function Ensure-UploadDirectory {
  if (-not (Test-Path -LiteralPath $UploadsDir)) {
    New-Item -ItemType Directory -Force -Path $UploadsDir | Out-Null
  }
}

function Get-Reason {
  param([int]$StatusCode)

  switch ($StatusCode) {
    200 { "OK"; break }
    204 { "No Content"; break }
    400 { "Bad Request"; break }
    403 { "Forbidden"; break }
    404 { "Not Found"; break }
    405 { "Method Not Allowed"; break }
    500 { "Internal Server Error"; break }
    default { "OK" }
  }
}

function Send-Response {
  param(
    [System.Net.Sockets.TcpClient]$Client,
    [int]$StatusCode,
    [string]$ContentType,
    [byte[]]$Body
  )

  if ($null -eq $Body) {
    $Body = [byte[]]@()
  }

  $header = @(
    "HTTP/1.1 $StatusCode $(Get-Reason -StatusCode $StatusCode)"
    "Content-Type: $ContentType"
    "Content-Length: $($Body.Length)"
    "Cache-Control: no-store"
    "Connection: close"
    "Access-Control-Allow-Origin: *"
    "Access-Control-Allow-Methods: GET, PUT, POST, OPTIONS"
    "Access-Control-Allow-Headers: Content-Type, Accept"
    ""
    ""
  ) -join "`r`n"

  $stream = $Client.GetStream()
  $headerBytes = $Utf8NoBom.GetBytes($header)
  $stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($Body.Length -gt 0) {
    $stream.Write($Body, 0, $Body.Length)
  }
  $stream.Flush()
}

function Send-Text {
  param(
    [System.Net.Sockets.TcpClient]$Client,
    [string]$Text,
    [int]$StatusCode = 200,
    [string]$ContentType = "text/plain; charset=utf-8"
  )

  Send-Response -Client $Client -StatusCode $StatusCode -ContentType $ContentType -Body ($Utf8NoBom.GetBytes($Text))
}

function Send-Json {
  param(
    [System.Net.Sockets.TcpClient]$Client,
    $Value,
    [int]$StatusCode = 200
  )

  $json = ConvertTo-Json -InputObject $Value -Depth 40
  Send-Text -Client $Client -Text $json -StatusCode $StatusCode -ContentType "application/json; charset=utf-8"
}

function Send-JsonFile {
  param(
    [System.Net.Sockets.TcpClient]$Client,
    [string]$Path
  )

  Send-Response -Client $Client -StatusCode 200 -ContentType "application/json; charset=utf-8" -Body ([System.IO.File]::ReadAllBytes($Path))
}

function Save-JsonPayload {
  param(
    [string]$Path,
    [string]$Body
  )

  if ([string]::IsNullOrWhiteSpace($Body)) {
    throw "Пустое тело запроса."
  }

  $trimmed = $Body.Trim()
  $parsed = $trimmed | ConvertFrom-Json

  if ($trimmed.StartsWith("[")) {
    $json = ConvertTo-Json -InputObject ([object[]]@($parsed)) -Depth 40
  } else {
    $json = ConvertTo-Json -InputObject $parsed -Depth 40
  }

  [System.IO.File]::WriteAllText($Path, $json, $Utf8NoBom)
}

function Get-UploadExtension {
  param(
    [string]$MimeType,
    [string]$FileName
  )

  switch (($MimeType | ForEach-Object { $_.ToLowerInvariant().Trim() })) {
    "image/png" { return ".png" }
    "image/jpeg" { return ".jpg" }
    "image/jpg" { return ".jpg" }
    "image/pjpeg" { return ".jpg" }
    "image/webp" { return ".webp" }
    "image/svg+xml" { return ".svg" }
  }

  switch ([System.IO.Path]::GetExtension($FileName).ToLowerInvariant()) {
    ".png" { return ".png" }
    ".jpg" { return ".jpg" }
    ".jpeg" { return ".jpg" }
    ".jfif" { return ".jpg" }
    ".webp" { return ".webp" }
    ".svg" { return ".svg" }
    default { throw "Формат изображения не поддерживается." }
  }
}

function Save-UploadPayload {
  param([string]$Body)

  if ([string]::IsNullOrWhiteSpace($Body)) {
    throw "Пустое тело запроса."
  }

  Ensure-UploadDirectory
  $payload = $Body | ConvertFrom-Json
  $extension = Get-UploadExtension -MimeType ([string]$payload.mimeType) -FileName ([string]$payload.name)
  $contentBase64 = [string]$payload.contentBase64

  if ([string]::IsNullOrWhiteSpace($contentBase64)) {
    throw "Нет данных изображения."
  }

  $bytes = [Convert]::FromBase64String($contentBase64)
  if ($bytes.Length -eq 0) {
    throw "Файл изображения пуст."
  }

  $fileName = "painting-{0}-{1}{2}" -f (Get-Date -Format "yyyyMMddHHmmss"), ([Guid]::NewGuid().ToString("N").Substring(0, 8)), $extension
  $targetPath = Join-Path $UploadsDir $fileName
  [System.IO.File]::WriteAllBytes($targetPath, $bytes)

  return "./studio/media/uploads/$fileName"
}

function Get-MimeType {
  param([string]$Path)

  switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
    ".html" { "text/html; charset=utf-8"; break }
    ".css" { "text/css; charset=utf-8"; break }
    ".js" { "text/javascript; charset=utf-8"; break }
    ".json" { "application/json; charset=utf-8"; break }
    ".svg" { "image/svg+xml"; break }
    ".png" { "image/png"; break }
    ".jpg" { "image/jpeg"; break }
    ".jpeg" { "image/jpeg"; break }
    ".jfif" { "image/jpeg"; break }
    ".webp" { "image/webp"; break }
    default { "application/octet-stream" }
  }
}

function Resolve-StaticPath {
  param([string]$RequestPath)

  $cleanPath = ($RequestPath -split "\?")[0]
  $relative = [Uri]::UnescapeDataString($cleanPath.TrimStart("/"))
  if ([string]::IsNullOrWhiteSpace($relative)) {
    $relative = "index.html"
  }

  $relative = $relative -replace "/", [System.IO.Path]::DirectorySeparatorChar
  $rootFull = [System.IO.Path]::GetFullPath($Root)
  $candidate = [System.IO.Path]::GetFullPath((Join-Path $Root $relative))

  if (-not $candidate.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    return $null
  }

  if ((Test-Path -LiteralPath $candidate -PathType Container)) {
    $candidate = Join-Path $candidate "index.html"
  }

  return $candidate
}

function Read-Request {
  param([System.Net.Sockets.TcpClient]$Client)

  $stream = $Client.GetStream()
  $buffer = New-Object byte[] 8192
  $memory = [System.IO.MemoryStream]::new()
  $headerEnd = -1
  $contentLength = 0

  while ($true) {
    $read = $stream.Read($buffer, 0, $buffer.Length)
    if ($read -le 0) {
      break
    }

    $memory.Write($buffer, 0, $read)
    $text = $Utf8NoBom.GetString($memory.ToArray())
    $headerEnd = $text.IndexOf("`r`n`r`n", [System.StringComparison]::Ordinal)

    if ($headerEnd -ge 0) {
      $headerLines = $text.Substring(0, $headerEnd) -split "`r`n"
      foreach ($line in $headerLines | Select-Object -Skip 1) {
        $separator = $line.IndexOf(":")
        if ($separator -gt 0) {
          $name = $line.Substring(0, $separator).Trim().ToLowerInvariant()
          $value = $line.Substring($separator + 1).Trim()
          if ($name -eq "content-length") {
            [int]::TryParse($value, [ref]$contentLength) | Out-Null
          }
        }
      }

      $bodyRead = $memory.Length - ($headerEnd + 4)
      while ($bodyRead -lt $contentLength) {
        $read = $stream.Read($buffer, 0, [Math]::Min($buffer.Length, $contentLength - $bodyRead))
        if ($read -le 0) {
          break
        }
        $memory.Write($buffer, 0, $read)
        $bodyRead += $read
      }
      break
    }
  }

  $allBytes = $memory.ToArray()
  if ($allBytes.Length -eq 0 -or $headerEnd -lt 0) {
    return $null
  }

  $allText = $Utf8NoBom.GetString($allBytes)
  $requestLine = ($allText.Substring(0, $headerEnd) -split "`r`n")[0]
  $parts = $requestLine -split " "
  if ($parts.Count -lt 2) {
    return $null
  }

  $bodyOffset = $headerEnd + 4
  $bodyLength = [Math]::Max(0, $allBytes.Length - $bodyOffset)
  $bodyBytes = New-Object byte[] $bodyLength
  if ($bodyLength -gt 0) {
    [Array]::Copy($allBytes, $bodyOffset, $bodyBytes, 0, $bodyLength)
  }

  return [pscustomobject]@{
    Method = $parts[0].ToUpperInvariant()
    Path = $parts[1]
    Body = $Utf8NoBom.GetString($bodyBytes)
  }
}

function Handle-Api {
  param(
    [System.Net.Sockets.TcpClient]$Client,
    $Request
  )

  $path = (($Request.Path -split "\?")[0]).TrimEnd("/")
  if ($path -eq "") {
    $path = "/"
  }

  if ($Request.Method -eq "OPTIONS") {
    Send-Response -Client $Client -StatusCode 204 -ContentType "text/plain; charset=utf-8" -Body ([byte[]]@())
    return $true
  }

  if ($Request.Method -eq "GET" -and $path -eq "/api/gallery") {
    Send-JsonFile -Client $Client -Path $GalleryPath
    return $true
  }

  if ($Request.Method -eq "GET" -and $path -eq "/api/accounts") {
    Send-JsonFile -Client $Client -Path $AccountsPath
    return $true
  }

  if ($Request.Method -eq "GET" -and $path -eq "/api/orders") {
    Send-JsonFile -Client $Client -Path $OrdersPath
    return $true
  }

  if ($Request.Method -eq "PUT" -and $path -eq "/api/gallery") {
    Save-JsonPayload -Path $GalleryPath -Body $Request.Body
    Send-Json -Client $Client -Value @{ ok = $true; file = "data/gallery.json" }
    return $true
  }

  if ($Request.Method -eq "PUT" -and $path -eq "/api/accounts") {
    Save-JsonPayload -Path $AccountsPath -Body $Request.Body
    Send-Json -Client $Client -Value @{ ok = $true; file = "data/accounts.json" }
    return $true
  }

  if ($Request.Method -eq "PUT" -and $path -eq "/api/orders") {
    Save-JsonPayload -Path $OrdersPath -Body $Request.Body
    Send-Json -Client $Client -Value @{ ok = $true; file = "data/orders.json" }
    return $true
  }

  if ($Request.Method -eq "POST" -and $path -eq "/api/upload-image") {
    $relativePath = Save-UploadPayload -Body $Request.Body
    Send-Json -Client $Client -Value @{ ok = $true; path = $relativePath }
    return $true
  }

  if ($path.StartsWith("/api/")) {
    Send-Json -Client $Client -Value @{ ok = $false; message = "Маршрут API не найден." } -StatusCode 404
    return $true
  }

  return $false
}

Ensure-StoreFile -Path $GalleryPath -DefaultValue "{}"
Ensure-StoreFile -Path $AccountsPath -DefaultValue "[]"
Ensure-StoreFile -Path $OrdersPath -DefaultValue "[]"
Ensure-UploadDirectory

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Parse("127.0.0.1"), $Port)
$listener.Start()

Write-Host "Atelier Marea is running at http://localhost:$Port/"
Write-Host "Press Ctrl+C to stop."

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    $client.ReceiveTimeout = 15000
    $client.SendTimeout = 15000

    try {
      $request = Read-Request -Client $client
      if ($null -eq $request) {
        Send-Text -Client $client -Text "Bad request" -StatusCode 400
        continue
      }

      if (Handle-Api -Client $client -Request $request) {
        continue
      }

      if ($request.Method -ne "GET") {
        Send-Text -Client $client -Text "Method not allowed" -StatusCode 405
        continue
      }

      $filePath = Resolve-StaticPath -RequestPath $request.Path
      if ($null -eq $filePath) {
        Send-Text -Client $client -Text "Forbidden" -StatusCode 403
        continue
      }

      if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
        Send-Text -Client $client -Text "Not found" -StatusCode 404
        continue
      }

      Send-Response -Client $client -StatusCode 200 -ContentType (Get-MimeType -Path $filePath) -Body ([System.IO.File]::ReadAllBytes($filePath))
    }
    catch {
      try {
        Send-Json -Client $client -Value @{ ok = $false; message = $_.Exception.Message } -StatusCode 500
      }
      catch {
      }
    }
    finally {
      $client.Close()
    }
  }
}
finally {
  $listener.Stop()
}
