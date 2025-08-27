// Main entry point for the chat application
let chatApp;

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing chat app...');
    
    // Check if we're on the chat page
    const chatContainer = document.querySelector('.chat-container');
    if (!chatContainer) {
        console.log('Not on chat page, skipping initialization');
        return;
    }
    
    try {
        console.log('Creating ChatApp instance...');
        chatApp = new ChatApp();
        console.log('Chat application initialized successfully');
    } catch (error) {
        console.error('Failed to initialize chat application:', error);
        // Don't redirect or refresh, just log the error
    }
});

// Global functions for HTML onclick handlers
function switchTab(tabName) {
    console.log('switchTab called with:', tabName);
    if (chatApp && chatApp.ui) {
        try {
            chatApp.ui.switchTab(tabName);
        } catch (error) {
            console.error('Error in switchTab:', error);
        }
    } else {
        console.warn('ChatApp or UI not available');
    }
}

function toggleSidebar() {
    console.log('toggleSidebar called');
    if (chatApp && chatApp.ui) {
        try {
            chatApp.ui.toggleSidebar();
        } catch (error) {
            console.error('Error in toggleSidebar:', error);
        }
    } else {
        console.warn('ChatApp or UI not available');
    }
}

function showMobileTab(tabName) {
    console.log('showMobileTab called with:', tabName);
    if (chatApp && chatApp.ui) {
        try {
            chatApp.ui.showMobileTab(tabName);
        } catch (error) {
            console.error('Error in showMobileTab:', error);
        }
    } else {
        console.warn('ChatApp or UI not available');
    }
}

function closeImageModal() {
    console.log('closeImageModal called');
    if (chatApp && chatApp.ui) {
        try {
            chatApp.ui.closeImageModal();
        } catch (error) {
            console.error('Error in closeImageModal:', error);
        }
    } else {
        console.warn('ChatApp or UI not available');
    }
}

// Logout function
async function logout() {
    console.log('logout called');
    try {
        if (typeof ApiService !== 'undefined') {
            await ApiService.logout();
        }
        window.location.href = '/login';
    } catch (error) {
        console.error('Logout failed:', error);
        window.location.href = '/login';
    }
}

// Prevent any unhandled errors from causing page refresh
window.addEventListener('error', (event) => {
    console.error('Global error caught:', event.error);
    event.preventDefault();
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    event.preventDefault();
});
