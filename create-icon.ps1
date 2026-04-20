# Create a simple icon for the application
Add-Type -AssemblyName System.Drawing

# Create a simple 256x256 bitmap
$bitmap = New-Object System.Drawing.Bitmap 256, 256
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)

# Set background to blue gradient
$brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::DodgerBlue)
$graphics.FillRectangle($brush, 0, 0, 256, 256)

# Add text "B" in white
$font = New-Object System.Drawing.Font ("Arial", 120, [System.Drawing.FontStyle]::Bold)
$textBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$textSize = $graphics.MeasureString("B", $font)
$x = ($bitmap.Width - $textSize.Width) / 2
$y = ($bitmap.Height - $textSize.Height) / 2
$graphics.DrawString("B", $font, $textBrush, $x, $y)

# Save as icon (we'll save as PNG first, then convert)
$bitmap.Save("public\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bitmap.Dispose()

Write-Host "Created icon.png - you can convert it to .ico using an online tool"
