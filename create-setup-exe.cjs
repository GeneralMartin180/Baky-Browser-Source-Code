const createWindowsInstaller = require('electron-winstaller').createWindowsInstaller;
const path = require('path');

createWindowsInstaller({
    appDirectory: path.join(__dirname, 'dist_bin', 'BakySearchBrowser-win32-x64'),
    outputDirectory: path.join(__dirname, 'installer'),
    authors: 'Martin',
    description: 'Baky Search Browser - A web search application',
    exe: 'BakySearchBrowser.exe',
    setupExe: 'BakySearchBrowser-Setup.exe',
    noMsi: true,
    skipUpdateIcon: true
}).then(() => {
    console.log('Setup.exe created successfully!');
    console.log('Location: installer/BakySearchBrowser-Setup.exe');
}).catch((err) => {
    console.error('Error creating setup.exe:', err);
});
