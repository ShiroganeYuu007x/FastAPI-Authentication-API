// =============================================
// FastAPI Auth - Shared Utilities
// =============================================

// API Configuration
const API_BASE = localStorage.getItem('apiUrl') || 'http://localhost:8000';

// =====================
// Token Management
// =====================

function getAccessToken() {
    return localStorage.getItem('accessToken') || '';
}

function getRefreshToken() {
    return localStorage.getItem('refreshToken') || '';
}

function saveTokens(accessToken, refreshToken) {
    localStorage.setItem('accessToken', accessToken);
    if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
    }
}

function clearTokens() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
}

function isLoggedIn() {
    return !!getAccessToken();
}

// =====================
// API Helper
// =====================

async function apiCall(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    const accessToken = getAccessToken();
    if (accessToken && !options.noAuth) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
        mode: 'cors'
    });

    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
}

// =====================
// Auth Guard
// =====================

function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function redirectIfLoggedIn(targetPage = 'dashboard.html') {
    if (isLoggedIn()) {
        window.location.href = targetPage;
        return true;
    }
    return false;
}

// =====================
// Server Status
// =====================

async function checkServerStatus() {
    try {
        const res = await fetch(`${API_BASE}/health`, {
            method: 'GET',
            mode: 'cors'
        });
        await res.json();
        return true;
    } catch (e) {
        console.error('Server check failed:', e.message);
        return false;
    }
}

// =====================
// JWT Utilities
// =====================

function base64UrlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) {
        str += '=';
    }
    try {
        return decodeURIComponent(atob(str).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
    } catch (e) {
        return atob(str);
    }
}

function decodeJWT(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) {
            throw new Error('Invalid JWT format');
        }

        const header = JSON.parse(base64UrlDecode(parts[0]));
        const payload = JSON.parse(base64UrlDecode(parts[1]));
        const signature = parts[2];

        return { header, payload, signature, parts };
    } catch (e) {
        console.error('Failed to decode JWT:', e);
        return null;
    }
}

function formatTimestamp(timestamp) {
    if (!timestamp) return '-';
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function getTimeRemaining(expTimestamp) {
    if (!expTimestamp) return '-';
    const now = Math.floor(Date.now() / 1000);
    const diff = expTimestamp - now;

    if (diff <= 0) {
        return '❌ EXPIRED';
    }

    const minutes = Math.floor(diff / 60);
    const seconds = diff % 60;

    if (minutes > 60) {
        const hours = Math.floor(minutes / 60);
        const remainingMins = minutes % 60;
        return `${hours}h ${remainingMins}m ${seconds}s`;
    }

    return `${minutes}m ${seconds}s`;
}

// =====================
// UI Helpers
// =====================

function showResponse(elementId, data, isError = false) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = JSON.stringify(data, null, 2);
    el.className = `response-box show ${isError ? 'error' : 'success'}`;
}

function showMessage(elementId, message, isError = false) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.className = `message ${isError ? 'error' : 'success'}`;
    el.style.display = 'block';
}

// =====================
// Navigation Helper
// =====================

function updateNavbar() {
    const authLinks = document.getElementById('authLinks');
    const userLinks = document.getElementById('userLinks');
    
    if (!authLinks || !userLinks) return;

    if (isLoggedIn()) {
        authLinks.style.display = 'none';
        userLinks.style.display = 'flex';
    } else {
        authLinks.style.display = 'flex';
        userLinks.style.display = 'none';
    }
}

async function handleLogout() {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
        try {
            await apiCall('/auth/logout', {
                method: 'POST',
                body: JSON.stringify({ refresh_token: refreshToken })
            });
        } catch (e) {
            console.error('Logout API error:', e);
        }
    }
    clearTokens();
    window.location.href = 'index.html';
}

// Initialize navbar on page load
document.addEventListener('DOMContentLoaded', () => {
    updateNavbar();
});
