const PHISHING_DOMAINS = [
    'unsafe-example.com',
    'phishing-test.com',
    'malware.test',
    'login-google-fake.com',
    'vyhraj-iphone.sk',
    'zadarmo-peniaze.cz'
];

const SUSPICIOUS_PATTERNS = [
    'free-money',
    'login-secure-update',
    'account-verify',
    'paypal-update-required'
];

module.exports = {
    isUrlUnsafe: (url) => {
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname.toLowerCase();

            // Check exact blocklist
            if (PHISHING_DOMAINS.includes(hostname)) {
                return { unsafe: true, reason: 'Known Phishing Domain' };
            }

            // Check suspicious keywords in hostname
            for (const pattern of SUSPICIOUS_PATTERNS) {
                if (hostname.includes(pattern)) {
                    return { unsafe: true, reason: 'Suspicious URL Pattern' };
                }
            }

            return { unsafe: false };
        } catch (e) {
            return { unsafe: false }; // Invalid URL, let browser handle it
        }
    }
};
