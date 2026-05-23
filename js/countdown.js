// Countdown timer for trial status

window.startCountdown = function (endDate, updateCallback) {
    const end = new Date(endDate).getTime();

    function updateCountdown() {
        const now = new Date().getTime();
        const distance = end - now;

        if (distance < 0) {
            // Trial expired
            updateCallback('expired', {
                days: 0,
                hours: 0,
                minutes: 0,
                seconds: 0
            }, 0);
            return;
        }

        // Calculate time remaining
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        // Calculate percentage (7 days total)
        const totalDays = 7;
        const elapsedDays = totalDays - (distance / (1000 * 60 * 60 * 24));
        const percentage = (elapsedDays / totalDays) * 100;

        updateCallback('active', {
            days: days,
            hours: hours,
            minutes: minutes,
            seconds: seconds
        }, percentage);

        // Update every second
        setTimeout(updateCountdown, 1000);
    }

    // Start the countdown
    updateCountdown();
};

// Auto-check trial expiration on any page
document.addEventListener('DOMContentLoaded', function () {
    const trialData = JSON.parse(localStorage.getItem('nayTrade_trialData') || '{}');

    if (trialData.claimed && trialData.trialEnds) {
        const now = new Date();
        const trialEnd = new Date(trialData.trialEnds);

        if (now > trialEnd) {
            // Trial expired, update status
            trialData.expired = true;
            localStorage.setItem('nayTrade_trialData', JSON.stringify(trialData));

            // If on trial status page, it will handle the UI
            // If on dashboard, redirect to trial status
            if (window.location.pathname.includes('dashboard')) {
                window.location.href = 'trial-status.html';
            }
        }
    }
});