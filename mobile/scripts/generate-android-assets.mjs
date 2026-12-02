import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(mobileDir, "assets");
const resDir = path.join(mobileDir, "android", "app", "src", "main", "res");

const psScript = `
Add-Type -AssemblyName System.Drawing
$assetsDir = '${assetsDir.replace(/'/g, "''")}'
$resDir = '${resDir.replace(/'/g, "''")}'

$appIconSrc = [System.Drawing.Image]::FromFile((Join-Path $assetsDir 'app-icon.png'))
$splashLockupSrc = New-Object System.Drawing.Bitmap (Join-Path $assetsDir 'splash-lockup.png')

function Save-ScaledSquare {
  param([System.Drawing.Image]$src, [int]$size, [string]$outPath, [double]$contentRatio = 1.0, [System.Drawing.Color]$bgColor, [bool]$roundMask = $false)
  $dir = Split-Path -Parent $outPath
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  if ($roundMask) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $size, $size)
    $g.SetClip($path)
    $path.Dispose()
  }
  $g.Clear($bgColor)
  $side = [int][Math]::Round($size * $contentRatio)
  $offset = [int][Math]::Floor(($size - $side) / 2)
  # Crop centered square from source if rectangular
  $srcSide = [Math]::Min($src.Width, $src.Height)
  $srcX = [int][Math]::Floor(($src.Width - $srcSide) / 2)
  $srcY = [int][Math]::Floor(($src.Height - $srcSide) / 2)
  $srcRect = New-Object System.Drawing.Rectangle $srcX, $srcY, $srcSide, $srcSide
  $dstRect = New-Object System.Drawing.Rectangle $offset, $offset, $side, $side
  $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Save-Splash {
  param([System.Drawing.Bitmap]$lockup, [int]$w, [int]$h, [string]$outPath)
  $dir = Split-Path -Parent $outPath
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $bg = $lockup.GetPixel(24, 24)
  $trimX = [int][Math]::Round($lockup.Width * 0.02)
  $trimY = [int][Math]::Round($lockup.Height * 0.06)
  $srcW = $lockup.Width - ($trimX * 2)
  $srcH = $lockup.Height - ($trimY * 2)
  $srcRect = New-Object System.Drawing.Rectangle $trimX, $trimY, $srcW, $srcH
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($bg)
  $targetW = [int][Math]::Round([Math]::Min($w * 0.56, $h * 0.45))
  $ratio = $srcH / [double]$srcW
  $targetH = [int][Math]::Round($targetW * $ratio)
  $x = [int][Math]::Floor(($w - $targetW) / 2)
  $y = [int][Math]::Floor(($h - $targetH) / 2)
  $dstRect = New-Object System.Drawing.Rectangle $x, $y, $targetW, $targetH
  $g.DrawImage($lockup, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$pineBg = [System.Drawing.Color]::FromArgb(29, 58, 51)
$transparent = [System.Drawing.Color]::Transparent

$iconSpecs = @(
  @{ dir = 'mipmap-mdpi';    launcher = 48;  fg = 108 },
  @{ dir = 'mipmap-hdpi';    launcher = 72;  fg = 162 },
  @{ dir = 'mipmap-xhdpi';   launcher = 96;  fg = 216 },
  @{ dir = 'mipmap-xxhdpi';  launcher = 144; fg = 324 },
  @{ dir = 'mipmap-xxxhdpi'; launcher = 192; fg = 432 }
)

foreach ($spec in $iconSpecs) {
  $base = Join-Path $resDir $spec.dir
  Save-ScaledSquare -src $appIconSrc -size $spec.launcher -outPath (Join-Path $base 'ic_launcher.png') -contentRatio 1.0 -bgColor $pineBg -roundMask $false
  Save-ScaledSquare -src $appIconSrc -size $spec.launcher -outPath (Join-Path $base 'ic_launcher_round.png') -contentRatio 1.0 -bgColor $pineBg -roundMask $true
  Save-ScaledSquare -src $appIconSrc -size $spec.fg -outPath (Join-Path $base 'ic_launcher_foreground.png') -contentRatio 0.66 -bgColor $transparent -roundMask $false
}

$splashSpecs = @(
  @{ dir = 'drawable';               w = 1080; h = 1920 },
  @{ dir = 'drawable-port-mdpi';     w = 320;  h = 480  },
  @{ dir = 'drawable-port-hdpi';     w = 480;  h = 800  },
  @{ dir = 'drawable-port-xhdpi';    w = 720;  h = 1280 },
  @{ dir = 'drawable-port-xxhdpi';   w = 960;  h = 1600 },
  @{ dir = 'drawable-port-xxxhdpi';  w = 1280; h = 1920 },
  @{ dir = 'drawable-land-mdpi';     w = 480;  h = 320  },
  @{ dir = 'drawable-land-hdpi';     w = 800;  h = 480  },
  @{ dir = 'drawable-land-xhdpi';    w = 1280; h = 720  },
  @{ dir = 'drawable-land-xxhdpi';   w = 1600; h = 960  },
  @{ dir = 'drawable-land-xxxhdpi';  w = 1920; h = 1280 }
)

foreach ($sp in $splashSpecs) {
  Save-Splash -lockup $splashLockupSrc -w $sp.w -h $sp.h -outPath (Join-Path (Join-Path $resDir $sp.dir) 'splash.png')
}

$appIconSrc.Dispose()
$splashLockupSrc.Dispose()
Write-Output 'Generated all Noldg Android launcher icons and splash screens successfully.'
`;

execFileSync("powershell", ["-NoProfile", "-Command", psScript], { stdio: "inherit" });
