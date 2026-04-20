# Simple installer script for Baky Search Browser
$SourcePath = ".\dist_bin\BakySearchBrowser-win32-x64"
$InstallerPath = ".\BakySearchBrowser-Setup.zip"
$TempPath = ".\temp_installer"

Write-Host "Creating installer for Baky Search Browser..."

# Create temporary directory
if (Test-Path $TempPath) {
    Remove-Item -Recurse -Force $TempPath
}
New-Item -ItemType Directory -Path $TempPath | Out-Null

# Copy application files
Write-Host "Copying application files..."
Copy-Item -Recurse -Force $SourcePath\* $TempPath

# Create a simple installer using PowerShell's built-in capabilities
Write-Host "Creating self-extracting installer..."

# Create a self-extracting archive
$compress = @{
    Path = "$TempPath\*"
    DestinationPath = $InstallerPath
    CompressionLevel = "Optimal"
}
Compress-Archive @compress

# Clean up
Remove-Item -Recurse -Force $TempPath

Write-Host "Installer created successfully: $InstallerPath"
Write-Host "To install: Extract the archive and run BakySearchBrowser.exe"
