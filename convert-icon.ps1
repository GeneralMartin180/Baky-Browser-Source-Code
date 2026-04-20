
param(
    [string]$InputPath,
    [string]$OutputPath
)

Add-Type -AssemblyName System.Drawing

$img = [System.Drawing.Image]::FromFile($InputPath)
$ms = New-Object System.IO.MemoryStream

# Create icon header
$ms.WriteByte(0); $ms.WriteByte(0) # Reserved
$ms.WriteByte(1); $ms.WriteByte(0) # Type (1=Icon)
$ms.WriteByte(1); $ms.WriteByte(0) # Count (1 image)

$width = $img.Width
if ($width -ge 256) { $width = 0 }
$height = $img.Height
if ($height -ge 256) { $height = 0 }

$ms.WriteByte($width)
$ms.WriteByte($height)
$ms.WriteByte(0) # ColorCount
$ms.WriteByte(0) # Reserved

$ms.WriteByte(0); $ms.WriteByte(0) # Planes
$ms.WriteByte(32); $ms.WriteByte(0) # BitCount

# Save image as PNG to memory to get size
$pngMs = New-Object System.IO.MemoryStream
$img.Save($pngMs, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngMs.ToArray()
$size = $pngBytes.Length

# Write size
$ms.WriteByte($size -band 0xFF)
$ms.WriteByte(($size -shr 8) -band 0xFF)
$ms.WriteByte(($size -shr 16) -band 0xFF)
$ms.WriteByte(($size -shr 24) -band 0xFF)

# Write offset (6 + 16 = 22)
$offset = 22
$ms.WriteByte($offset -band 0xFF)
$ms.WriteByte(($offset -shr 8) -band 0xFF)
$ms.WriteByte(($offset -shr 16) -band 0xFF)
$ms.WriteByte(($offset -shr 24) -band 0xFF)

# Write PNG data
$ms.Write($pngBytes, 0, $pngBytes.Length)

# Save to file
[System.IO.File]::WriteAllBytes($OutputPath, $ms.ToArray())

$img.Dispose()
$ms.Dispose()
$pngMs.Dispose()

Write-Host "Converted $InputPath to $OutputPath"
