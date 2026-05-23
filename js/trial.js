// PERBAIKAN 1: UPDATE FUNGSI VALIDASI TRIAL DATA
function validateTrialData() {
    const issues = [];
    let trialData = {};
    let deviceInfo = {};

    try {
        // Ambil data dengan format yang konsisten
        trialData = JSON.parse(localStorage.getItem('nayTrade_trialData') || '{}');
        deviceInfo = JSON.parse(localStorage.getItem('nayTrade_deviceInfo') || '{}');

        console.log('Trial Data:', trialData);
        console.log('Device Info:', deviceInfo);

        // Validasi 1: Cek apakah trial sudah di-claim
        if (!trialData.claimed) {
            issues.push({
                type: 'trial_not_claimed',
                message: 'Trial belum diklaim',
                redirect: 'dashboard.html'
            });
        }

        // Validasi 2: Cek apakah trial sudah expired
        if (trialData.trialEnds) {
            const now = new Date();
            const trialEnd = new Date(trialData.trialEnds);

            if (now > trialEnd) {
                issues.push({
                    type: 'trial_expired',
                    message: 'Trial telah berakhir',
                    redirect: 'dashboard.html'
                });
            }
        }

    } catch (error) {
        console.error('Error parsing trial data:', error);
        issues.push({
            type: 'data_error',
            message: 'Error membaca data trial',
            redirect: 'dashboard.html'
        });
    }

    return {
        trialData,
        deviceInfo,
        issues,
        isValid: issues.length === 0
    };
}

// PERBAIKAN 2: UPDATE FUNGSI UNTUK MENAMPILKAN STATUS
function showTrialStatus(trialData, deviceInfo) {
    console.log('Displaying trial status:', { trialData, deviceInfo });

    // Sembunyikan warning mobile jika ada
    const mobileWarning = document.getElementById('mobile-warning');
    if (mobileWarning) {
        mobileWarning.style.display = 'none';
    }

    // Tampilkan konten utama
    const dashboardContainer = document.querySelector('.dashboard-container');
    if (dashboardContainer) {
        dashboardContainer.style.display = 'block';
    }

    // Update UI dengan data trial
    updateTrialUI(trialData, deviceInfo);

    // Inisialisasi countdown timer
    if (trialData.trialEnds) {
        initializeCountdown(trialData.trialEnds);
    }

    // Update status tombol download bot
    updateDownloadButton(trialData);
}

// PERBAIKAN 3: UPDATE FUNGSI UPDATE UI
function updateTrialUI(trialData, deviceInfo) {
    console.log('Updating UI with:', { trialData, deviceInfo });

    // Format tanggal untuk display
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (error) {
            return 'Invalid Date';
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            return date.toLocaleTimeString('id-ID');
        } catch (error) {
            return 'Invalid Time';
        }
    };

    // Data untuk ditampilkan
    const displayData = {
        // Data dari trialData
        'trial-id': trialData.deviceId || deviceInfo.device_id || 'N/A',
        'account-type': 'Free Trial',
        'start-date': formatDate(trialData.trialStarted || deviceInfo.trial_started_at),
        'end-date': formatDate(trialData.trialEnds || deviceInfo.trial_ends_at),
        'start-time': formatTime(trialData.trialStarted || deviceInfo.trial_started_at),
        'end-time': formatTime(trialData.trialEnds || deviceInfo.trial_ends_at),

        // Status tambahan
        'bot-download-status': trialData.botDownloaded ? 'Sudah Diunduh' : 'Belum Diunduh',
        'last-updated': trialData.lastUpdated ? formatDate(trialData.lastUpdated) : 'N/A'
    };

    // Update semua elemen
    Object.keys(displayData).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = displayData[id];

            // Tambahkan styling khusus untuk status download
            if (id === 'bot-download-status') {
                element.className = trialData.botDownloaded ? 'status-downloaded' : 'status-pending';
            }
        }
    });

    // Update progress bar jika ada
    updateTrialProgress(trialData);
}

// PERBAIKAN 4: FUNGSI COUNTDOWN YANG LEBIH AKURAT
function initializeCountdown(trialEnds) {
    const countdownElement = document.getElementById('countdown-timer');
    if (!countdownElement) return;

    function updateCountdown() {
        const now = new Date();
        const expiry = new Date(trialEnds);
        const timeLeft = expiry - now;

        if (timeLeft < 0) {
            countdownElement.textContent = "Trial telah berakhir";
            countdownElement.className = 'countdown-expired';

            // Auto-redirect setelah trial expired
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 5000);

            return;
        }

        // Hitung waktu tersisa
        const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

        // Format tampilan
        let countdownText = '';
        if (days > 0) {
            countdownText = `${days} hari ${hours} jam`;
        } else if (hours > 0) {
            countdownText = `${hours} jam ${minutes} menit`;
        } else {
            countdownText = `${minutes} menit ${seconds} detik`;
        }

        countdownElement.textContent = countdownText;

        // Update styling berdasarkan waktu tersisa
        if (days < 1) {
            countdownElement.className = 'countdown-warning';
        } else if (days < 3) {
            countdownElement.className = 'countdown-alert';
        } else {
            countdownElement.className = 'countdown-normal';
        }
    }

    // Update segera dan setiap detik
    updateCountdown();
    const intervalId = setInterval(updateCountdown, 1000);

    // Simpan interval ID untuk cleanup
    window.trialCountdownInterval = intervalId;
}

// PERBAIKAN 5: UPDATE TOMBOL DOWNLOAD BOT
function updateDownloadButton(trialData) {
    const downloadBtn = document.getElementById('download-bot-btn');
    if (!downloadBtn) return;

    if (trialData.botDownloaded) {
        downloadBtn.textContent = '✅ Bot Sudah Diunduh';
        downloadBtn.disabled = true;
        downloadBtn.className = 'btn-downloaded';

        // Tambahkan timestamp jika ada
        if (trialData.downloadedAt) {
            const timestamp = new Date(trialData.downloadedAt).toLocaleString('id-ID');
            const infoSpan = document.createElement('span');
            infoSpan.className = 'download-info';
            infoSpan.textContent = ` (Diunduh: ${timestamp})`;
            downloadBtn.appendChild(infoSpan);
        }
    } else {
        downloadBtn.textContent = '⬇️ Unduh Bot Trading';
        downloadBtn.disabled = false;
        downloadBtn.className = 'btn-download';

        // Tambahkan event listener
        downloadBtn.onclick = function () {
            if (window.downloadBot) {
                window.downloadBot();
                // Refresh status setelah download
                setTimeout(() => {
                    const newTrialData = JSON.parse(localStorage.getItem('nayTrade_trialData') || '{}');
                    updateDownloadButton(newTrialData);
                }, 1000);
            } else {
                window.showAlert('Fungsi download bot tidak tersedia', 'error');
            }
        };
    }
}

// PERBAIKAN 6: FUNGSI UTAMA YANG DISESUAIKAN
document.addEventListener('DOMContentLoaded', function () {
    console.log('Trial Status Page - Loading...');

    // 1. Cek session token dulu
    const sessionToken = sessionStorage.getItem('nayTrade_session_token');
    if (!sessionToken) {
        console.log('No session token, redirecting to login');
        window.location.href = 'login.html';
        return;
    }

    // 2. Validasi device (non-blocking)
    if (window.isDesktopDevice && !window.isDesktopDevice()) {
        const mobileWarning = document.getElementById('mobile-warning');
        if (mobileWarning) {
            mobileWarning.style.display = 'flex';
        }
        // Lanjutkan meski di mobile, hanya tampilkan warning
    }

    // 3. Validasi trial data
    setTimeout(() => {
        const { trialData, deviceInfo, issues, isValid } = validateTrialData();

        if (!isValid) {
            // Tampilkan error dan redirect
            const primaryIssue = issues[0];
            console.log('Trial validation failed:', primaryIssue);

            // Tampilkan pesan error di UI
            showErrorMessage(primaryIssue.message);

            // Redirect setelah delay
            setTimeout(() => {
                window.location.href = primaryIssue.redirect;
            }, 3000);

            return;
        }

        // 4. Jika valid, tampilkan status trial
        console.log('Trial valid, showing status');
        showTrialStatus(trialData, deviceInfo);

        // 5. Setup auto-refresh setiap 30 detik
        setupAutoRefresh();

    }, 500);
});

// FUNGSI BANTUAN TAMBAHAN
function showErrorMessage(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <div class="error-content">
            <h3>⚠️ Perhatian</h3>
            <p>${message}</p>
            <p>Mengarahkan ke dashboard dalam 3 detik...</p>
        </div>
    `;

    document.body.appendChild(errorDiv);
}

function setupAutoRefresh() {
    // Refresh data setiap 30 detik
    setInterval(() => {
        const { trialData, deviceInfo } = validateTrialData();
        updateTrialUI(trialData, deviceInfo);
    }, 30000);
}

function updateTrialProgress(trialData) {
    const progressBar = document.getElementById('trial-progress');
    if (!progressBar || !trialData.trialStarted || !trialData.trialEnds) return;

    const start = new Date(trialData.trialStarted);
    const end = new Date(trialData.trialEnds);
    const now = new Date();

    const totalDuration = end - start;
    const elapsed = now - start;

    let percentage = (elapsed / totalDuration) * 100;
    percentage = Math.min(100, Math.max(0, percentage));

    progressBar.style.width = `${percentage}%`;

    // Update label progress
    const progressLabel = document.getElementById('progress-label');
    if (progressLabel) {
        progressLabel.textContent = `${Math.round(percentage)}%`;
    }
}

// Cleanup interval saat halaman ditutup
window.addEventListener('beforeunload', function () {
    if (window.trialCountdownInterval) {
        clearInterval(window.trialCountdownInterval);
    }
});