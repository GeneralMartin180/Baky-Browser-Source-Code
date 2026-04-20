const fs = require('fs');

// Simulated Virus Signatures (Filename patterns)
const VIRUS_SIGNATURES = [
    'virus',
    'malware',
    'trojan',
    'eicar',
    'ransomware',
    'infected'
];

// Dangerous extensions to warn about (not auto-delete, but maybe strictly scan)
const DANGEROUS_EXTENSIONS = ['.exe', '.bat', '.cmd', '.sh', '.msi'];

module.exports = {
    scanDownload: (downloadItem) => {
        const filename = downloadItem.getFilename().toLowerCase();

        // 1. Check for malicious keywords in filename
        for (const sig of VIRUS_SIGNATURES) {
            if (filename.includes(sig)) {
                return {
                    safe: false,
                    reason: `Threat detected: ${sig.toUpperCase()}_SIGNATURE`
                };
            }
        }

        // 2. (Optional) In a real app, we would hash the file and check VirusTotal API here.
        // For this demo, we assume everything else is safe unless it's explicitly "bad".

        return { safe: true };
    }
};
