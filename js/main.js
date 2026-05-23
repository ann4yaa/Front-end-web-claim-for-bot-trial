// main.js - Enhanced with MySQL compatibility and session management

// ============================================
// 1. DEVICE DETECTION & VALIDATION
// ============================================

// Check if device is desktop
window.isDesktopDevice = function () {
    const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
    const isMobile = mobileRegex.test(navigator.userAgent);
    const isSmallScreen = window.innerWidth < 768;

    return !isMobile && !isSmallScreen;
};

// Generate device fingerprint untuk MySQL compatibility
window.generateDeviceFingerprint = function () {
    const components = [
        navigator.userAgent,
        navigator.platform,
        navigator.language,
        screen.width + 'x' + screen.height,
        new Date().getTimezoneOffset(),
        (navigator.hardwareConcurrency || 'unknown'),
        (navigator.deviceMemory || 'unknown')
    ].join('|');

    // Simple hash function for consistent device ID
    let hash = 0;
    for (let i = 0; i < components.length; i++) {
        const char = components.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }

    return 'device_' + Math.abs(hash).toString(16);
};

// Generate or retrieve device ID
window.generateDeviceId = function () {
    // Try to get existing device ID
    const existingId = localStorage.getItem('nayTrade_deviceId');
    if (existingId) return existingId;

    // Generate new device ID using fingerprint
    const deviceId = window.generateDeviceFingerprint();

    // Store device info
    const deviceInfo = {
        id: deviceId,
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        screenResolution: screen.width + 'x' + screen.height,
        language: navigator.language,
        timezone: new Date().getTimezoneOffset(),
        generatedAt: new Date().toISOString()
    };

    localStorage.setItem('nayTrade_deviceId', deviceId);
    localStorage.setItem('nayTrade_deviceInfo', JSON.stringify(deviceInfo));

    return deviceId;
};

// Validate current device
window.validateCurrentDevice = function () {
    const storedDeviceId = localStorage.getItem('nayTrade_deviceId');
    const currentDeviceId = window.generateDeviceFingerprint();

    return storedDeviceId === currentDeviceId;
};

// ============================================
// 2. SESSION MANAGEMENT (MySQL Version)
// ============================================

// Check if user is logged in (MySQL version)
window.isLoggedIn = function () {
    const userData = localStorage.getItem('nayTrade_userData');
    const sessionToken = sessionStorage.getItem('nayTrade_session_token');

    console.log('isLoggedIn check:', {
        hasUserData: !!userData,
        hasSessionToken: !!sessionToken,
        userData: userData,
        sessionToken: sessionToken
    });

    // Also check if session is still valid (not expired)
    const sessionTime = sessionStorage.getItem('nayTrade_session_time');
    if (sessionTime) {
        const sessionAge = Date.now() - parseInt(sessionTime);
        const maxSessionAge = 24 * 60 * 60 * 1000; // 24 hours

        if (sessionAge > maxSessionAge) {
            console.log('Session expired');
            window.clearSession();
            return false;
        }
    }

    const isLoggedIn = !!(userData && sessionToken);
    console.log('isLoggedIn result:', isLoggedIn);
    return isLoggedIn;
};

// Create new session
window.createSession = function (userData) {
    const sessionToken = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

    // Store session data
    sessionStorage.setItem('nayTrade_session_token', sessionToken);
    sessionStorage.setItem('nayTrade_session_time', Date.now().toString());

    // Store user data
    if (userData) {
        localStorage.setItem('nayTrade_userData', JSON.stringify(userData));
        sessionStorage.setItem('user_email', userData.email || '');
    }

    // Initialize device ID if not exists
    if (!localStorage.getItem('nayTrade_deviceId')) {
        window.generateDeviceId();
    }

    return sessionToken;
};

// Validate session
window.validateSession = function () {
    return window.isLoggedIn();
};

// Clear session (logout)
window.clearSession = function () {
    // Clear session storage
    sessionStorage.removeItem('nayTrade_session_token');
    sessionStorage.removeItem('nayTrade_session_time');
    sessionStorage.removeItem('user_email');

    // Keep user data in localStorage for future logins
    // Only clear on explicit logout
};

// Complete logout function (MySQL version)
window.logoutUser = function () {
    // Get user data before clearing
    const userData = JSON.parse(localStorage.getItem('nayTrade_userData') || '{}');

    // Clear all session data
    sessionStorage.clear();

    // Clear only specific local storage items
    localStorage.removeItem('nayTrade_session_token');
    localStorage.removeItem('nayTrade_trialData');

    // Keep user data and device info for future logins
    // localStorage.removeItem('nayTrade_userData'); // Uncomment for complete logout

    // Redirect to login
    window.location.href = 'login.html';

    // Optional: Send logout signal to server
    // window.sendLogoutSignal(userData.email);
};

// ============================================
// 3. NAVIGATION & UI FUNCTIONS
// ============================================

// Navigate to dashboard
window.navigateToDashboard = function () {
    if (window.validateSession()) {
        window.location.href = 'dashboard.html';
    } else {
        window.location.href = 'login.html';
    }
};

// Navigate to trial status
window.navigateToTrialStatus = function () {
    window.location.href = 'trial-status.html';
};

// Update navigation user info
window.updateNavigationUserInfo = function () {
    const userData = JSON.parse(localStorage.getItem('nayTrade_userData') || '{}');

    if (userData.email) {
        // Update all user email elements
        const userEmailElements = document.querySelectorAll('.user-email');
        userEmailElements.forEach(element => {
            element.textContent = userData.email;
        });

        // Update user name if available
        if (userData.name) {
            const userNameElements = document.querySelectorAll('.user-name');
            userNameElements.forEach(element => {
                element.textContent = userData.name;
            });
        }
    }
};

// ============================================
// 4. UTILITY FUNCTIONS
// ============================================

// Format countdown time
window.formatCountdown = function (seconds) {
    const days = Math.floor(seconds / (24 * 60 * 60));
    const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((seconds % (60 * 60)) / 60);
    const secs = Math.floor(seconds % 60);

    return {
        days: days.toString(),
        hours: hours.toString().padStart(2, '0'),
        minutes: minutes.toString().padStart(2, '0'),
        seconds: secs.toString().padStart(2, '0'),
        totalHours: (days * 24) + hours
    };
};

// Update progress bar with animation
window.updateProgressBar = function (percentage, elementId = 'progressFill') {
    const progressFill = document.getElementById(elementId);
    if (progressFill) {
        // Remove transition for instant update if needed
        progressFill.style.transition = 'width 1s ease';
        progressFill.style.width = Math.min(100, Math.max(0, percentage)) + '%';
    }
};

// Show loading overlay
window.showLoading = function (message = 'Loading...') {
    // Remove existing loader if any
    window.hideLoading();

    const loader = document.createElement('div');
    loader.className = 'loading-overlay';
    loader.innerHTML = `
        <div class="loading-content glass-card">
            <div class="loading-spinner">
                <div class="spinner-circle"></div>
                <div class="spinner-circle"></div>
                <div class="spinner-circle"></div>
            </div>
            <p class="loading-message">${message}</p>
        </div>
    `;

    // Add styles if not exist
    if (!document.getElementById('loading-styles')) {
        const styles = document.createElement('style');
        styles.id = 'loading-styles';
        styles.textContent = `
            .loading-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999;
            }
            
            .loading-content {
                padding: 2rem;
                text-align: center;
                min-width: 200px;
            }
            
            .loading-spinner {
                display: flex;
                justify-content: center;
                gap: 8px;
                margin-bottom: 1rem;
            }
            
            .spinner-circle {
                width: 12px;
                height: 12px;
                background: #667eea;
                border-radius: 50%;
                animation: bounce 1.4s infinite ease-in-out both;
            }
            
            .spinner-circle:nth-child(1) { animation-delay: -0.32s; }
            .spinner-circle:nth-child(2) { animation-delay: -0.16s; }
            
            .loading-message {
                color: #e2e8f0;
                margin: 0;
                font-size: 0.9rem;
            }
            
            @keyframes bounce {
                0%, 80%, 100% { transform: scale(0); }
                40% { transform: scale(1); }
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(loader);
    return loader;
};

// Hide loading overlay
window.hideLoading = function () {
    const loader = document.querySelector('.loading-overlay');
    if (loader) {
        loader.remove();
    }
};

// Show error message
window.showError = function (message, duration = 5000) {
    // Remove existing error if any
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <div class="error-content glass-card">
            <div class="error-icon">
                <i class="fas fa-exclamation-circle"></i>
            </div>
            <div class="error-text">
                <h4>Error</h4>
                <p>${message}</p>
            </div>
            <button class="error-dismiss" onclick="this.closest('.error-message').remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    // Add styles if not exist
    if (!document.getElementById('error-styles')) {
        const styles = document.createElement('style');
        styles.id = 'error-styles';
        styles.textContent = `
            .error-message {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                animation: slideIn 0.3s ease;
                max-width: 400px;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            
            .error-content {
                display: flex;
                align-items: flex-start;
                gap: 1rem;
                padding: 1rem;
                background: rgba(244, 67, 54, 0.1);
                border: 1px solid rgba(244, 67, 54, 0.2);
                border-radius: 12px;
            }
            
            .error-icon {
                color: #F44336;
                font-size: 1.5rem;
                margin-top: 0.25rem;
            }
            
            .error-text h4 {
                margin: 0 0 0.25rem 0;
                color: #e2e8f0;
                font-size: 0.9rem;
            }
            
            .error-text p {
                margin: 0;
                color: #94a3b8;
                font-size: 0.85rem;
                line-height: 1.4;
            }
            
            .error-dismiss {
                background: transparent;
                border: none;
                color: #94a3b8;
                cursor: pointer;
                padding: 0.25rem;
                border-radius: 4px;
                transition: all 0.2s ease;
                margin-left: auto;
            }
            
            .error-dismiss:hover {
                color: #e2e8f0;
                background: rgba(255, 255, 255, 0.1);
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(errorDiv);

    // Auto remove after duration
    setTimeout(() => {
        if (errorDiv.parentElement) {
            errorDiv.remove();
        }
    }, duration);

    return errorDiv;
};

// Show success message
window.showSuccess = function (message, duration = 3000) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.innerHTML = `
        <div class="success-content glass-card">
            <div class="success-icon">
                <i class="fas fa-check-circle"></i>
            </div>
            <div class="success-text">
                <p>${message}</p>
            </div>
        </div>
    `;

    // Add to document
    if (!document.getElementById('success-styles')) {
        const styles = document.createElement('style');
        styles.id = 'success-styles';
        styles.textContent = `
            .success-message {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                animation: slideIn 0.3s ease;
                max-width: 300px;
            }
            
            .success-content {
                display: flex;
                align-items: center;
                gap: 1rem;
                padding: 1rem;
                background: rgba(0, 200, 83, 0.1);
                border: 1px solid rgba(0, 200, 83, 0.2);
                border-radius: 12px;
            }
            
            .success-icon {
                color: #00C853;
                font-size: 1.5rem;
            }
            
            .success-text p {
                margin: 0;
                color: #e2e8f0;
                font-size: 0.9rem;
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(successDiv);

    // Auto remove
    setTimeout(() => {
        if (successDiv.parentElement) {
            successDiv.remove();
        }
    }, duration);

    return successDiv;
};

// ============================================
// 5. INITIALIZATION FUNCTION
// ============================================

// Initialize application
window.initializeApp = function () {
    console.log('initializeApp called for:', window.location.pathname);

    // HANYA check device - JANGAN check session di sini
    if (!window.isDesktopDevice()) {
        console.log('Not desktop device');
        const mobileWarning = document.getElementById('mobile-warning');
        if (mobileWarning) {
            mobileWarning.style.display = 'flex';
            const mainContent = document.querySelector('.dashboard-container, .trial-status-section, .dashboard-layout');
            if (mainContent) {
                mainContent.style.display = 'none';
            }
        }
        return false;
    }

    console.log('Desktop device OK');

    // Update navigation user info jika sudah login
    if (window.isLoggedIn()) {
        window.updateNavigationUserInfo();
    }

    // Set up logout functionality
    const logoutLinks = document.querySelectorAll('.logout');
    logoutLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            window.logoutUser();
        });
    });

    return true;
};

// Check session hanya untuk halaman yang memerlukan login
// Tapi tidak mengarahkan ulang jika sudah di halaman yang terproteksi
const isProtectedPage = window.location.pathname.includes('dashboard') ||
    window.location.pathname.includes('trial-status');

if (isProtectedPage) {
    if (!window.isLoggedIn()) {
        // Jika belum login dan mencoba akses halaman terproteksi
        window.location.href = 'login.html';
        return false;
    }
    // Jika sudah login, lanjutkan tanpa hambatan
    console.log('User already authenticated, proceeding to protected page');
}

// Update navigation user info jika sudah login
if (window.isLoggedIn()) {
    window.updateNavigationUserInfo();
}

// Set up logout functionality
const logoutLinks = document.querySelectorAll('.logout');
logoutLinks.forEach(link => {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        window.logoutUser();
    });
});

// Add session time update every minute
setInterval(() => {
    if (window.isLoggedIn()) {
        sessionStorage.setItem('nayTrade_session_time', Date.now().toString());
    }
}, 60000); // Update every minute

return true;
};

// ============================================
// 6. DEBUG & DEVELOPMENT FUNCTIONS
// ============================================

// Debug function to check all stored data
window.debugStorage = function () {
    console.log('=== DEBUG STORAGE ===');

    // Local Storage
    console.log('Local Storage:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('nayTrade')) {
            try {
                const value = JSON.parse(localStorage.getItem(key));
                console.log(`  ${key}:`, value);
            } catch {
                console.log(`  ${key}:`, localStorage.getItem(key));
            }
        }
    }

    // Session Storage
    console.log('Session Storage:');
    for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        console.log(`  ${key}:`, sessionStorage.getItem(key));
    }

    // Device Info
    console.log('Device Fingerprint:', window.generateDeviceFingerprint());
    console.log('Device ID:', localStorage.getItem('nayTrade_deviceId'));
    console.log('Is Logged In:', window.isLoggedIn());
    console.log('Session Valid:', window.validateSession());
};

// Clear all app data (for testing)
window.clearAllData = function () {
    if (confirm('Are you sure you want to clear all app data? This cannot be undone.')) {
        // Clear all nayTrade related data
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('nayTrade')) {
                keysToRemove.push(key);
            }
        }

        keysToRemove.forEach(key => localStorage.removeItem(key));
        sessionStorage.clear();

        console.log('All app data cleared');
        window.location.reload();
    }
};

// ============================================
// 7. DOM CONTENT LOADED INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function () {
    console.log('=== MAIN.JS LOADED ===');
    console.log('Current URL:', window.location.href);
    console.log('Session token exists:', !!sessionStorage.getItem('nayTrade_session_token'));
    console.log('User data exists:', !!localStorage.getItem('nayTrade_userData'));

    // Step 1: Check protected page access FIRST
    const canAccess = window.checkProtectedPageAccess();
    if (!canAccess) {
        console.log('Access denied or redirecting...');
        return;
    }

    // Step 2: Initialize app (device check only)
    const isInitialized = window.initializeApp();

    if (!isInitialized) {
        console.log('App initialization failed (likely device check)');
        return;
    }

    console.log('App initialized successfully');

    // Step 3: Update UI based on login status
    if (window.isLoggedIn()) {
        console.log('User is logged in, updating UI');
        window.updateNavigationUserInfo();
    }
});

// Add keyboard shortcuts
document.addEventListener('keydown', function (e) {
    // Ctrl + D for debug (development only)
    if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        window.debugStorage();
    }

    // Ctrl + L for logout
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        window.logoutUser();
    }

    // Escape to close modals/overlays
    if (e.key === 'Escape') {
        const overlays = document.querySelectorAll('.loading-overlay, .error-message, .success-message');
        overlays.forEach(overlay => overlay.remove());
    }
});

// Add keyboard shortcuts
document.addEventListener('keydown', function (e) {
    // Ctrl + D for debug (development only)
    if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        window.debugStorage();
    }

    // Ctrl + L for logout
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        window.logoutUser();
    }

    // Escape to close modals/overlays
    if (e.key === 'Escape') {
        const overlays = document.querySelectorAll('.loading-overlay, .error-message, .success-message');
        overlays.forEach(overlay => overlay.remove());
    }
});

// ============================================
// 8. EXPORT FUNCTIONS FOR MODULES
// ============================================

// Export functions for use in other modules
window.AppUtils = {
    isDesktopDevice: window.isDesktopDevice,
    generateDeviceId: window.generateDeviceId,
    isLoggedIn: window.isLoggedIn,
    createSession: window.createSession,
    logoutUser: window.logoutUser,
    showLoading: window.showLoading,
    hideLoading: window.hideLoading,
    showError: window.showError,
    showSuccess: window.showSuccess,
    formatCountdown: window.formatCountdown,
    updateProgressBar: window.updateProgressBar
};

// ============================================
// 9. PROTECTED PAGE HANDLER
// ============================================

window.checkProtectedPageAccess = function () {
    const currentPath = window.location.pathname;
    const protectedPages = ['dashboard.html', 'trial-status.html'];
    const currentPage = currentPath.split('/').pop();

    console.log('checkProtectedPageAccess:', {
        currentPage: currentPage,
        isProtected: protectedPages.includes(currentPage),
        isLoggedIn: window.isLoggedIn()
    });

    // Jika di protected page tapi belum login
    if (protectedPages.includes(currentPage) && !window.isLoggedIn()) {
        console.log('Redirecting to login from protected page');
        // Redirect ke login hanya jika belum di login page
        if (!window.location.href.includes('login.html')) {
            window.location.href = 'login.html';
            return false;
        }
    }

    // Jika di login page tapi sudah login
    if (currentPage === 'login.html' && window.isLoggedIn()) {
        console.log('Already logged in, redirecting to dashboard');
        window.location.href = 'dashboard.html';
        return false;
    }

    return true;
};