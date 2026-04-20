const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

exports.default = async function afterPack(context) {
    if (context.electronPlatformName !== 'win32') {
        return;
    }

    const executableName = `${context.packager.appInfo.productFilename}.exe`;
    const executablePath = path.join(context.appOutDir, executableName);
    const iconPath = path.join(context.packager.projectDir, 'public', 'BakyBrowser.ico');
    const rceditPath = path.join(context.packager.projectDir, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe');

    if (!fs.existsSync(executablePath) || !fs.existsSync(iconPath) || !fs.existsSync(rceditPath)) {
        return;
    }

    const appInfo = context.packager.appInfo;
    const version = appInfo.version || '0.1.0';
    const companyName = 'Martin';
    const productName = appInfo.productName || 'Baky Browser';
    const fileDescription = appInfo.description || productName;

    const result = spawnSync(rceditPath, [
        executablePath,
        '--set-icon', iconPath,
        '--set-version-string', 'CompanyName', companyName,
        '--set-version-string', 'FileDescription', fileDescription,
        '--set-version-string', 'ProductName', productName,
        '--set-version-string', 'InternalName', productName,
        '--set-version-string', 'OriginalFilename', executableName,
        '--set-version-string', 'LegalCopyright', `Copyright ${new Date().getFullYear()} ${companyName}`,
        '--set-file-version', version,
        '--set-product-version', version
    ], {
        stdio: 'inherit'
    });

    if (result.status !== 0) {
        throw new Error(`rcedit failed for ${executableName} with exit code ${result.status}`);
    }
};
