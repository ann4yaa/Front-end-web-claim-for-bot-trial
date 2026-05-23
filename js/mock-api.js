// Mock API for device and trial management

window.mockAPI = {
    // Mock database
    database: {
        blockedDevices: JSON.parse(localStorage.getItem('nayTrade_blockedDevices') || '[]'),
        trialRecords: JSON.parse(localStorage.getItem('nayTrade_trialData') || '{}'),
        deviceLog: JSON.parse(localStorage.getItem('nayTrade_deviceLog') || '[]')
    },

    // Check if device is blocked
    isDeviceBlocked: function (deviceId) {
        return this.database.blockedDevices.includes(deviceId);
    },

    // Block a device
    blockDevice: function (deviceId) {
        if (!this.database.blockedDevices.includes(deviceId)) {
            this.database.blockedDevices.push(deviceId);
            localStorage.setItem('nayTrade_blockedDevices', JSON.stringify(this.database.blockedDevices));
        }
        return true;
    },

    // Unblock a device
    unblockDevice: function (deviceId) {
        const index = this.database.blockedDevices.indexOf(deviceId);
        if (index > -1) {
            this.database.blockedDevices.splice(index, 1);
            localStorage.setItem('nayTrade_blockedDevices', JSON.stringify(this.database.blockedDevices));
            return true;
        }
        return false;
    },

    // Get trial data for device
    getTrialData: function (deviceId) {
        if (this.database.trialRecords.deviceId === deviceId) {
            return this.database.trialRecords;
        }
        return null;
    },

    // Create trial record
    createTrial: function (deviceId) {
        const trialStart = new Date();
        const trialEnd = new Date(trialStart);
        trialEnd.setDate(trialEnd.getDate() + 7);

        this.database.trialRecords = {
            deviceId: deviceId,
            trialStarted: trialStart.toISOString(),
            trialEnds: trialEnd.toISOString(),
            claimed: true,
            botDownloaded: false,
            permanentLock: true
        };

        localStorage.setItem('nayTrade_trialData', JSON.stringify(this.database.trialRecords));

        // Also block the device
        this.blockDevice(deviceId);

        return this.database.trialRecords;
    },

    // Mark bot as downloaded
    markBotDownloaded: function (deviceId) {
        if (this.database.trialRecords.deviceId === deviceId) {
            this.database.trialRecords.botDownloaded = true;
            this.database.trialRecords.downloadedAt = new Date().toISOString();
            localStorage.setItem('nayTrade_trialData', JSON.stringify(this.database.trialRecords));
            return true;
        }
        return false;
    },

    // Get all devices data
    getAllDevices: function () {
        return {
            blocked: this.database.blockedDevices,
            trial: this.database.trialRecords,
            log: this.database.deviceLog,
            deviceLockEnabled: localStorage.getItem('nayTrade_deviceLockEnabled') !== 'false'
        };
    }
};

// Alias for backward compatibility
window.checkDeviceStatus = async function (deviceId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            if (window.mockAPI.isDeviceBlocked(deviceId)) {
                resolve('locked');
            } else {
                const trialData = window.mockAPI.getTrialData(deviceId);
                if (trialData) {
                    if (new Date(trialData.trialEnds) > new Date()) {
                        resolve('active');
                    } else {
                        window.mockAPI.blockDevice(deviceId);
                        resolve('locked');
                    }
                } else {
                    resolve('new');
                }
            }
        }, 500);
    });
};