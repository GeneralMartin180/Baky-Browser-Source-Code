const createWindowsInstaller = require('electron-winstaller').createWindowsInstaller;
const path = require('path');
const fs = require('fs');

const appDir = path.join(__dirname, 'dist_bin', 'BakyBrowser-win32-x64');

// Create a dummy package.json because electron-winstaller is picky
const resourcesDir = path.join(appDir, 'resources');
const dummyAppDir = path.join(resourcesDir, 'app');
if (!fs.existsSync(dummyAppDir)) {
    fs.mkdirSync(dummyAppDir, { recursive: true });
}
fs.writeFileSync(path.join(dummyAppDir, 'package.json'), JSON.stringify({
    name: 'BakyBrowser',
    version: '1.0.0',
    description: 'Baky Browser',
    main: 'electron/main.cjs' // doesn't matter, just for winstaller
}));

createWindowsInstaller({
    appDirectory: appDir,
    outputDirectory: path.join(__dirname, 'installer'),
    authors: 'Martin',
    description: 'Baky Browser - Modern web search application',
    exe: 'BakyBrowser.exe',
    setupExe: 'BakyBrowser-Setup.exe',
    noMsi: true,
    skipUpdateIcon: true,
    name: 'BakyBrowser',
    title: 'Baky Browser',
    version: '1.0.0'
}).then(() => {
    console.log('Professional Setup.exe created successfully!');

    // Clean up dummy
    fs.rmSync(dummyAppDir, { recursive: true, force: true });

    // Check file size
    const setupPath = path.join(__dirname, 'installer', 'BakyBrowser-Setup.exe');
    const stats = fs.statSync(setupPath);
    console.log(`File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
}).catch((err) => {
    console.error('Error creating setup.exe:', err);
});
