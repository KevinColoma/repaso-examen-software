Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outDir = (Resolve-Path $outDir).Path

function New-RoundedPath {
    param([float]$X, [float]$Y, [float]$W, [float]$H, [float]$R)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $R * 2
    $path.AddArc($X, $Y, $d, $d, 180, 90)
    $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
    $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
    $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-Icon {
    param(
        [int]$Size,
        [string]$File,
        [bool]$Maskable = $false,
        [bool]$Rounded = $true
    )

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.Clear([System.Drawing.Color]::Transparent)

    $scale = $Size / 512.0
    $inset = if ($Maskable) { 0 } else { 10 * $scale }
    $radius = if ($Maskable) { 0 } else { 112 * $scale }
    $rect = New-Object System.Drawing.RectangleF($inset, $inset, ($Size - 2 * $inset), ($Size - 2 * $inset))

    if ($Rounded -and -not $Maskable) {
        $bgPath = New-RoundedPath -X $rect.X -Y $rect.Y -W $rect.Width -H $rect.Height -R $radius
        $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(67, 56, 202), [System.Drawing.Color]::FromArgb(14, 165, 233), 130)
        $g.FillPath($brush, $bgPath)
        $brush.Dispose()
        $bgPath.Dispose()
    } else {
        $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(67, 56, 202), [System.Drawing.Color]::FromArgb(14, 165, 233), 130)
        $g.FillRectangle($brush, $rect)
        $brush.Dispose()
    }

    # Tarjeta blanca central
    $cardW = 286 * $scale
    $cardH = 286 * $scale
    $cardX = ($Size - $cardW) / 2
    $cardY = ($Size - $cardH) / 2 - (10 * $scale)
    $cardPath = New-RoundedPath -X $cardX -Y $cardY -W $cardW -H $cardH -R (62 * $scale)
    $shadowPath = New-RoundedPath -X ($cardX + 6 * $scale) -Y ($cardY + 14 * $scale) -W $cardW -H $cardH -R (62 * $scale)
    $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(42, 0, 0, 0))
    $g.FillPath($shadowBrush, $shadowPath)
    $shadowBrush.Dispose()
    $shadowPath.Dispose()
    $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.FillPath($white, $cardPath)
    $cardPath.Dispose()

    # Signo de interrogación
    $font = New-Object System.Drawing.Font('Segoe UI', (214 * $scale), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $indigo = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(67, 56, 202))
    $textRect = New-Object System.Drawing.RectangleF($cardX, ($cardY - (8 * $scale)), $cardW, $cardH)
    $g.DrawString('?', $font, $indigo, $textRect, $format)

    # Insignia de check
    $badgeSize = 104 * $scale
    $badgeX = $cardX + $cardW - $badgeSize * 0.72
    $badgeY = $cardY + $cardH - $badgeSize * 0.66
    $badgeRect = New-Object System.Drawing.RectangleF($badgeX, $badgeY, $badgeSize, $badgeSize)
    $teal = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(13, 148, 136))
    $g.FillEllipse($teal, $badgeRect)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, (13 * $scale))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($pen, ($badgeX + 25 * $scale), ($badgeY + 53 * $scale), ($badgeX + 43 * $scale), ($badgeY + 71 * $scale))
    $g.DrawLine($pen, ($badgeX + 43 * $scale), ($badgeY + 71 * $scale), ($badgeX + 79 * $scale), ($badgeY + 33 * $scale))

    $path = Join-Path $outDir $File
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)

    $pen.Dispose()
    $teal.Dispose()
    $indigo.Dispose()
    $white.Dispose()
    $font.Dispose()
    $format.Dispose()
    $g.Dispose()
    $bmp.Dispose()
    Write-Output "Creado $path"
}

New-Icon -Size 512 -File 'icon-512.png' -Maskable $false -Rounded $true
New-Icon -Size 192 -File 'icon-192.png' -Maskable $false -Rounded $true
New-Icon -Size 180 -File 'apple-touch-icon.png' -Maskable $true -Rounded $false
New-Icon -Size 512 -File 'icon-maskable-512.png' -Maskable $true -Rounded $false
