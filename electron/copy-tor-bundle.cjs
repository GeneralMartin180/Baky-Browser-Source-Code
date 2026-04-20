const fs = require('fs');
const path = require('path');

function findLatestPortableBuild(distDir) {
    if (!fs.existsSync(distDir)) {
        return null;
    }

    const candidates = fs.readdirSync(distDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /-win32-x64$/i.test(entry.name))
        .map((entry) => {
            const fullPath = path.join(distDir, entry.name);
            return {
                fullPath,
                modifiedAt: fs.statSync(fullPath).mtimeMs
            };
        })
        .sort((a, b) => b.modifiedAt - a.modifiedAt);

    return candidates[0]?.fullPath || null;
}

function main() {
    const workspaceRoot = process.cwd();
    const sourceDir = path.join(workspaceRoot, 'tor-bundle');
    const distDir = path.join(workspaceRoot, 'dist_bin');
    const portableBuildDir = findLatestPortableBuild(distDir);

    if (!fs.existsSync(sourceDir)) {
        throw new Error(`Tor bundle source not found: ${sourceDir}`);
    }

    if (!portableBuildDir) {
        throw new Error(`Portable build directory not found in ${distDir}`);
    }

    const destinationDir = path.join(portableBuildDir, 'resources', 'tor-bundle');
    fs.rmSync(destinationDir, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(destinationDir), { recursive: true });
    fs.cpSync(sourceDir, destinationDir, { recursive: true });

    console.log(`[TorBundle] Copied ${sourceDir} -> ${destinationDir}`);
}

main();
