class DeviceManager {
    constructor() {
        this.apiBase = '/api/';
        this.deviceId = null;
        this.userEmail = null;
    }

    // Generate device ID
    async generateDeviceId() {
        try {
            // Get stable device identifiers
            const components = [
                navigator.userAgent,
                navigator.platform,
                navigator.language || navigator.userLanguage,
                navigator.hardwareConcurrency || 'unknown',
                window.screen.width + 'x' + window.screen.height + 'x' + window.screen.colorDepth,
                new Date().getTimezoneOffset(),
                // Try to get persistent storage ID
                localStorage.getItem('nayTrade_device_persistent') || ''
            ];

            const fingerprint = components.join('|');

            // Generate hash
            const encoder = new TextEncoder();
            const data = encoder.encode(fingerprint);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

            const deviceId = 'DEV-' + hashHex.substring(0, 24).toUpperCase();

            // Store for persistence
            localStorage.setItem('nayTrade_device_id', deviceId);
            localStorage.setItem('nayTrade_device_persistent', hashHex.substring(24, 32));

            return deviceId;

        } catch (error) {
            console.error('Error generating device ID:', error);
            // Fallback to session-based ID
            return 'DEV-SESS-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        }
    }

    // Check device status via API
    async checkDeviceStatus(email, deviceId) {
        try {
            const response = await fetch(this.apiBase + 'device.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'check_device',
                    email: email,
                    device_id: deviceId
                })
            });

            const result = await response.json();
            return result;

        } catch (error) {
            console.error('Error checking device status:', error);
            return {
                success: false,
                message: 'Network error',
                data: { status: 'error' }
            };
        }
    }

    // Start trial
    async startTrial(email, deviceId, deviceName = 'Unknown Device') {
        try {
            const response = await fetch(this.apiBase + 'device.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'start_trial',
                    email: email,
                    device_id: deviceId,
                    device_name: deviceName
                })
            });

            const result = await response.json();
            return result;

        } catch (error) {
            console.error('Error starting trial:', error);
            return { success: false, message: 'Network error' };
        }
    }

    // Download bot
    async downloadBot(email, deviceId) {
        try {
            const response = await fetch(this.apiBase + 'device.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'download_bot',
                    email: email,
                    device_id: deviceId
                })
            });

            const result = await response.json();

            if (result.success && result.data.bot_content) {
                // Create and download the file
                this.downloadFile(result.data.bot_content, result.data.filename);

                // Store download record locally
                this.recordDownload(email, deviceId);

                return { success: true, message: 'Bot downloaded successfully' };
            } else {
                return result;
            }

        } catch (error) {
            console.error('Error downloading bot:', error);
            return { success: false, message: 'Network error' };
        }
    }

    // Download file to user's device
    downloadFile(content, filename) {
        const blob = new Blob([content], { type: 'text/x-python' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Record download locally
    recordDownload(email, deviceId) {
        const downloads = JSON.parse(localStorage.getItem('nayTrade_downloads') || '[]');
        downloads.push({
            email: email,
            deviceId: deviceId,
            timestamp: new Date().toISOString(),
            type: 'bot_file'
        });
        localStorage.setItem('nayTrade_downloads', JSON.stringify(downloads));
    }

    // Get device info
    getDeviceInfo() {
        const userAgent = navigator.userAgent;
        let browserName = "Unknown";
        let browserVersion = "Unknown";

        // Parse browser info
        if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
            browserName = "Chrome";
            const match = userAgent.match(/Chrome\/(\d+)/);
            browserVersion = match ? match[1] : "Unknown";
        } else if (userAgent.includes("Firefox")) {
            browserName = "Firefox";
            const match = userAgent.match(/Firefox\/(\d+)/);
            browserVersion = match ? match[1] : "Unknown";
        } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
            browserName = "Safari";
            const match = userAgent.match(/Version\/(\d+)/);
            browserVersion = match ? match[1] : "Unknown";
        } else if (userAgent.includes("Edg")) {
            browserName = "Edge";
            const match = userAgent.match(/Edg\/(\d+)/);
            browserVersion = match ? match[1] : "Unknown";
        }

        return {
            browser: `${browserName} ${browserVersion}`,
            platform: navigator.platform,
            screen: `${window.screen.width}×${window.screen.height} (${window.screen.colorDepth}bit)`,
            language: navigator.language || navigator.userLanguage,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            cookiesEnabled: navigator.cookieEnabled,
            online: navigator.onLine
        };
    }

    // Check if device is desktop
    isDesktop() {
        const userAgent = navigator.userAgent;
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
        const isTablet = /iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent);
        const screenWidth = window.screen.width;

        return !isMobile && !isTablet && screenWidth > 768;
    }

    // Validate session
    validateSession() {
        const sessionToken = localStorage.getItem('nayTrade_session_token');
        const userEmail = localStorage.getItem('nayTrade_user_email');
        const sessionExpiry = localStorage.getItem('nayTrade_session_expiry');

        if (!sessionToken || !userEmail) {
            return false;
        }

        if (sessionExpiry) {
            const expiryDate = new Date(sessionExpiry);
            if (expiryDate < new Date()) {
                // Session expired
                this.clearSession();
                return false;
            }
        }

        return { sessionToken, userEmail };
    }

    // Clear session
    clearSession() {
        localStorage.removeItem('nayTrade_session_token');
        localStorage.removeItem('nayTrade_user_email');
        localStorage.removeItem('nayTrade_session_expiry');
        sessionStorage.clear();
    }

    // Set session
    setSession(token, email, expiryDays = 30) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + expiryDays);

        localStorage.setItem('nayTrade_session_token', token);
        localStorage.setItem('nayTrade_user_email', email);
        localStorage.setItem('nayTrade_session_expiry', expiryDate.toISOString());
    }

    // Calculate time remaining
    calculateTimeRemaining(endDate) {
        const end = new Date(endDate);
        const now = new Date();
        const diff = end - now;

        if (diff <= 0) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        return {
            days,
            hours,
            minutes,
            seconds,
            expired: false,
            formatted: `${days}d ${hours}h ${minutes}m ${seconds}s`,
            compact: `${days}:${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
        };
    }
}

// Create global instance
window.deviceManager = new DeviceManager();