// UI Manager for handling DOM manipulation and UI state
class UIManager {
    constructor() {
        console.log('Initializing UIManager...');
        
        this.elements = {
            // Header elements
            currentUser: document.getElementById('currentUser'),
            logoutBtn: document.getElementById('logoutBtn'),
            
            // Sidebar elements
            sidebar: document.getElementById('sidebar'),
            overlay: document.getElementById('overlay'),
            userSearch: document.getElementById('userSearch'),
            conversationsList: document.getElementById('conversationsList'),
            friendsList: document.getElementById('friendsList'),
            requestsList: document.getElementById('requestsList'),
            
            // Chat elements
            welcomeScreen: document.getElementById('welcomeScreen'),
            chatInterface: document.getElementById('chatInterface'),
            chatTitle: document.getElementById('chatTitle'),
            statusText: document.getElementById('statusText'),
            messagesContainer: document.getElementById('messagesContainer'),
            typingIndicator: document.getElementById('typingIndicator'),
            messageInput: document.getElementById('messageInput'),
            sendBtn: document.getElementById('sendBtn'),
            imageInput: document.getElementById('imageInput'),
            
            // Modal elements
            imageModal: document.getElementById('imageModal'),
            modalImage: document.getElementById('modalImage')
        };
        
        // Log which elements were found
        console.log('UIManager elements found:', Object.keys(this.elements).filter(key => this.elements[key] !== null));
        
        this.currentTab = 'conversations';
        this.currentConversation = null;
        
        console.log('UIManager initialized');
    }
    
    // Tab management
    switchTab(tabName) {
        // Hide all content
        Object.values(this.elements).forEach(el => {
            if (el && el.classList && el.classList.contains) {
                if (el.classList.contains('conversations-list') || 
                    el.classList.contains('friends-list') || 
                    el.classList.contains('requests-list')) {
                    el.classList.remove('active');
                }
            }
        });
        
        // Remove active class from all tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Show selected content and activate tab
        const contentElement = this.elements[`${tabName}List`];
        if (contentElement) {
            contentElement.classList.add('active');
        }
        
        // Find and activate the clicked tab
        const clickedTab = event.target;
        if (clickedTab && clickedTab.classList) {
            clickedTab.classList.add('active');
        }
        
        this.currentTab = tabName;
    }
    
    // Sidebar management
    toggleSidebar() {
        if (this.elements.sidebar && this.elements.overlay) {
            this.elements.sidebar.classList.toggle('active');
            this.elements.overlay.classList.toggle('active');
        }
    }
    
    // Show chat interface
    showChatInterface(conversation) {
        if (this.elements.welcomeScreen && this.elements.chatInterface) {
            this.elements.welcomeScreen.style.display = 'none';
            this.elements.chatInterface.style.display = 'flex';
            this.elements.chatInterface.style.flexDirection = 'column';
        }
        
        // Hide all mobile content areas when chatting
        const mobileContents = document.querySelectorAll('.mobile-content');
        mobileContents.forEach(content => content.style.display = 'none');
        
        this.currentConversation = conversation;
        this.updateChatHeader(conversation);
    }
    
    // Show welcome screen
    showWelcomeScreen() {
        if (this.elements.welcomeScreen && this.elements.chatInterface) {
            this.elements.welcomeScreen.style.display = 'flex';
            this.elements.chatInterface.style.display = 'none';
        }
        
        // Show mobile content areas again when returning to welcome screen
        const mobileContents = document.querySelectorAll('.mobile-content');
        mobileContents.forEach(content => content.style.display = 'none');
        
        // Show the active mobile tab content
        const activeMobileContent = document.querySelector('.mobile-content.active');
        if (activeMobileContent) {
            activeMobileContent.style.display = 'block';
        }
        
        this.currentConversation = null;
    }
    
    // Update chat header
    updateChatHeader(conversation) {
        if (this.elements.chatTitle) {
            this.elements.chatTitle.textContent = `💬 ${conversation.otherUsername}`;
        }
        if (this.elements.statusText) {
            this.elements.statusText.textContent = 'Online';
        }
    }
    
    // Add message to chat
    addMessage(message, isOwn = false) {
        const messagesContainer = this.elements.messagesContainer;
        if (!messagesContainer) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isOwn ? 'own' : 'other'}`;
        
        // Add sender info for other messages
        if (!isOwn) {
            const senderInfo = document.createElement('div');
            senderInfo.className = 'message-sender';
            senderInfo.textContent = message.username || 'Unknown';
            messageDiv.appendChild(senderInfo);
        }
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        if (message.message_type === 'image') {
            // Image message
            const img = document.createElement('img');
            img.src = message.file_path;
            img.alt = message.file_name || 'Image';
            img.className = 'message-image';
            img.onclick = () => this.openImageModal(message.file_path);
            img.onerror = () => {
                console.error('Failed to load image:', message.file_path);
                img.style.display = 'none';
                const errorText = document.createElement('div');
                errorText.className = 'image-error';
                errorText.textContent = 'Image failed to load';
                messageContent.appendChild(errorText);
            };
            messageContent.appendChild(img);
        } else {
            // Text message
            messageContent.textContent = Utils.escapeHtml(message.message);
        }
        
        const messageTime = document.createElement('div');
        messageTime.className = 'message-time';
        messageTime.textContent = Utils.formatTime(message.created_at);
        
        messageDiv.appendChild(messageContent);
        messageDiv.appendChild(messageTime);
        messagesContainer.appendChild(messageDiv);
        
        Utils.scrollToBottom(messagesContainer);
    }
    
    // Clear messages
    clearMessages() {
        if (this.elements.messagesContainer) {
            this.elements.messagesContainer.innerHTML = '';
        }
    }
    
    // Show typing indicator
    showTypingIndicator(username) {
        const indicator = this.elements.typingIndicator;
        if (indicator) {
            indicator.textContent = `${username} is typing...`;
            indicator.style.display = 'block';
        }
    }
    
    // Hide typing indicator
    hideTypingIndicator() {
        const indicator = this.elements.typingIndicator;
        if (indicator) {
            indicator.style.display = 'none';
        }
    }
    
    // Open image modal
    openImageModal(imageSrc) {
        const modal = this.elements.imageModal;
        const modalImage = this.elements.modalImage;
        
        if (modal && modalImage) {
            modalImage.src = imageSrc;
            modal.style.display = 'block';
        }
    }
    
    // Close image modal
    closeImageModal() {
        const modal = this.elements.imageModal;
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    // Handle window resize
    handleResize() {
        if (window.innerWidth > CONFIG.UI.MOBILE_BREAKPOINT) {
            // Desktop: hide overlay
            if (this.elements.overlay) {
                this.elements.overlay.classList.remove('active');
            }
            if (this.elements.sidebar) {
                this.elements.sidebar.classList.remove('active');
            }
        }
    }
    
    // Mobile tab switching
    showMobileTab(tabName) {
        // Hide all mobile content
        const mobileContents = document.querySelectorAll('.mobile-content');
        mobileContents.forEach(content => content.classList.remove('active'));
        
        // Remove active class from all tabs
        const mobileTabs = document.querySelectorAll('.mobile-tab');
        mobileTabs.forEach(tab => tab.classList.remove('active'));
        
        // Show selected content and activate tab
        const selectedContent = document.getElementById(`mobile${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`);
        const selectedTab = document.querySelector(`[onclick="showMobileTab('${tabName}')"]`);
        
        if (selectedContent) selectedContent.classList.add('active');
        if (selectedTab) selectedTab.classList.add('active');
        
        // Store the active tab in localStorage for persistence
        localStorage.setItem('activeMobileTab', tabName);
        
        // Load content for the selected tab
        this.loadMobileTabContent(tabName);
    }
    
    // Load content for mobile tabs
    loadMobileTabContent(tabName) {
        // Don't show loading messages - let the main app populate content
        // The content will be loaded when the app initializes
        console.log('Mobile tab switched to:', tabName);
    }
}
