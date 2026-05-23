// storage.js - Enhanced for MySQL API

const API_BASE_URL = window.location.origin + '/naytrade/api'; // Sesuaikan path

window.StorageHelper = {
    // Safely get item from localStorage
    get: function (key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    },

    // Safely set item in localStorage
    set: function (key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to localStorage:', error);
            return false;
        }
    },

    // Remove item from localStorage
    remove: function (key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from localStorage:', error);
            return false;
        }
    },

    // Clear all nayTrade data (for testing)
    clearAll: function () {
        const keys = Object.keys(localStorage).filter(key => key.startsWith('nayTrade_'));
        keys.forEach(key => localStorage.removeItem(key));
        return true;
    },

    // NEW: Register user with MySQL
    registerUser: async function (email, password, deviceFingerprint) {
        try {
            const response = await fetch(`${API_BASE_URL}/register.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    password: password,
                    confirm_password: password,
                    device_fingerprint: deviceFingerprint,
                    device_info: {
                        user_agent: navigator.userAgent,
                        platform: navigator.platform,
                        language: navigator.language,
                        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
                    }
                })
            });

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, message: 'Network error' };
        }
    },

    // NEW: Login user with MySQL
    loginUser: async function (email, password, deviceFingerprint) {
        try {
            const response = await fetch(`${API_BASE_URL}/login.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    password: password,
                    device_fingerprint: deviceFingerprint,
                    device_info: {
                        user_agent: navigator.userAgent,
                        platform: navigator.platform,
                        language: navigator.language
                    }
                })
            });

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Network error' };
        }
    },

    // NEW: Check device status with MySQL
    checkDeviceStatus: async function (deviceFingerprint) {
        try {
            const response = await fetch(`${API_BASE_URL}/device.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    device_fingerprint: deviceFingerprint
                })
            });

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Device check error:', error);
            return { success: false, message: 'Network error' };
        }
    },

    // NEW: Claim trial for device
    claimTrial: async function (deviceFingerprint, userId) {
        try {
            const response = await fetch(`${API_BASE_URL}/device.php`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    device_fingerprint: deviceFingerprint,
                    user_id: userId
                })
            });

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Claim trial error:', error);
            return { success: false, message: 'Network error' };
        }
    },

    // Get all trial-related data
    getTrialData: function () {
        return {
            deviceId: localStorage.getItem('nayTrade_deviceId'),
            trialData: this.get('nayTrade_trialData', {}),
            userData: this.get('nayTrade_userData', {}),
            sessionToken: sessionStorage.getItem('nayTrade_session_token')
        };
    },

    // Check if trial is active
    isTrialActive: function () {
        const trialData = this.get('nayTrade_trialData', {});

        if (!trialData.claimed) {
            return false;
        }

        if (!trialData.trialEnds) {
            return false;
        }

        const now = new Date();
        const trialEnd = new Date(trialData.trialEnds);

        return now <= trialEnd;
    },

    // Get time remaining in trial
    getTimeRemaining: function () {
        const trialData = this.get('nayTrade_trialData', {});

        if (!trialData.claimed || !trialData.trialEnds) {
            return null;
        }

        const now = new Date();
        const trialEnd = new Date(trialData.trialEnds);
        const distance = trialEnd - now;

        if (distance < 0) {
            return {
                expired: true,
                days: 0,
                hours: 0,
                minutes: 0,
                seconds: 0
            };
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        return {
            expired: false,
            days: days,
            hours: hours,
            minutes: minutes,
            seconds: seconds,
            totalSeconds: Math.floor(distance / 1000)
        };
    }
};

// Initialize storage on load
document.addEventListener('DOMContentLoaded', function () {
    // Ensure device ID exists
    if (!localStorage.getItem('nayTrade_deviceId')) {
        window.generateDeviceId();
    }

    // Check if user is logged in
    const userData = localStorage.getItem('nayTrade_userData');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            // Update UI jika ada elemen user email
            const userEmailElements = document.querySelectorAll('.user-email');
            userEmailElements.forEach(element => {
                if (user.email) {
                    element.textContent = user.email;
                }
            });
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }
});