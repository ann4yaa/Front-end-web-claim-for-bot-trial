class AuthManager {
    constructor() {
        this.apiBase = '/api/';
        this.isAuthenticated = this.checkAuth();
    }

    // Check authentication status
    checkAuth() {
        const token = localStorage.getItem('nayTrade_session_token');
        const email = localStorage.getItem('nayTrade_user_email');

        if (!token || !email) {
            return false;
        }

        // Check expiry
        const expiry = localStorage.getItem('nayTrade_session_expiry');
        if (expiry) {
            const expiryDate = new Date(expiry);
            if (expiryDate < new Date()) {
                this.logout();
                return false;
            }
        }

        return true;
    }

    // Register user
    async register(name, email, password) {
        try {
            const response = await fetch(this.apiBase + 'register.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: name,
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (result.success) {
                // Store session
                this.setSession(
                    result.data.session_token,
                    result.data.email,
                    result.data.name
                );

                return result;
            } else {
                return result;
            }

        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, message: 'Network error' };
        }
    }

    // Login user
    async login(email, password) {
        try {
            const response = await fetch(this.apiBase + 'login.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (result.success) {
                // Store session
                this.setSession(
                    result.data.session_token,
                    result.data.email,
                    result.data.name
                );

                return result;
            } else {
                return result;
            }

        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Network error' };
        }
    }

    // Set session data
    setSession(token, email, name) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30); // 30 days expiry

        localStorage.setItem('nayTrade_session_token', token);
        localStorage.setItem('nayTrade_user_email', email);
        localStorage.setItem('nayTrade_user_name', name);
        localStorage.setItem('nayTrade_session_expiry', expiryDate.toISOString());

        this.isAuthenticated = true;

        // Also store in sessionStorage for current session
        sessionStorage.setItem('nayTrade_logged_in', 'true');
        sessionStorage.setItem('nayTrade_user_email', email);
    }

    // Logout
    logout() {
        localStorage.removeItem('nayTrade_session_token');
        localStorage.removeItem('nayTrade_user_email');
        localStorage.removeItem('nayTrade_user_name');
        localStorage.removeItem('nayTrade_session_expiry');

        sessionStorage.removeItem('nayTrade_logged_in');
        sessionStorage.removeItem('nayTrade_user_email');

        this.isAuthenticated = false;

        // Redirect to home
        window.location.href = 'index.html';
    }

    // Get current user
    getCurrentUser() {
        if (!this.isAuthenticated) {
            return null;
        }

        return {
            email: localStorage.getItem('nayTrade_user_email'),
            name: localStorage.getItem('nayTrade_user_name'),
            token: localStorage.getItem('nayTrade_session_token')
        };
    }

    // Protect route
    protectRoute() {
        if (!this.isAuthenticated) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }

    // Redirect if authenticated
    redirectIfAuthenticated() {
        if (this.isAuthenticated) {
            window.location.href = 'device-verify.html';
            return true;
        }
        return false;
    }
}

// Create global instance
window.authManager = new AuthManager();