// Main chat application class
class ChatApp {
    constructor() {
        this.currentUser = null;
        this.conversations = [];
        this.friends = [];
        this.friendRequests = [];
        this.pendingRequests = [];
        this.currentConversation = null;
        this.typingTimeout = null;
        
        // Initialize services
        this.api = ApiService;
        this.socket = new SocketService();
        this.ui = new UIManager();
        
        // Bind methods
        this.handleNewMessage = this.handleNewMessage.bind(this);
        this.handleConversationJoined = this.handleConversationJoined.bind(this);
        this.handleUserTyping = this.handleUserTyping.bind(this);
        this.handleFriendRequestReceived = this.handleFriendRequestReceived.bind(this);
        this.handleFriendRequestAccepted = this.handleFriendRequestAccepted.bind(this);
        this.handleFriendRequestDeclined = this.handleFriendRequestDeclined.bind(this);
        
        this.init();
    }
    
    // Initialize the application
    async init() {
        try {
            console.log('Starting ChatApp initialization...');
            
            // Get current user
            console.log('Getting current user...');
            this.currentUser = await this.api.getCurrentUser();
            console.log('Current user:', this.currentUser);
            
            // Connect to Socket.IO
            console.log('Connecting to Socket.IO...');
            this.socket.connect();
            
            // Wait a moment for socket to connect, then authenticate
            setTimeout(() => {
                console.log('Authenticating socket...');
                this.socket.authenticate(this.currentUser.id, this.currentUser.username);
            }, 1000);
            
            // Setup event listeners
            console.log('Setting up event listeners...');
            this.setupEventListeners();
            
            // Setup socket handlers
            console.log('Setting up socket handlers...');
            this.setupSocketHandlers();
            
            // Load initial data
            console.log('Loading initial data...');
            await this.loadInitialData();
            
            console.log('Chat app initialized successfully');
        } catch (error) {
            console.error('Failed to initialize chat app:', error);
            // Don't throw the error, just log it
        }
    }
    
    // Setup DOM event listeners
    setupEventListeners() {
        // Message input
        if (this.ui.elements.messageInput) {
            this.ui.elements.messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
            
            this.ui.elements.messageInput.addEventListener('input', Utils.debounce(() => {
                this.sendTypingIndicator(true);
            }, 500));
        }
        
        // Send button
        if (this.ui.elements.sendBtn) {
            this.ui.elements.sendBtn.addEventListener('click', () => this.sendMessage());
        }
        
        // User search
        if (this.ui.elements.userSearch) {
            this.ui.elements.userSearch.addEventListener('input', Utils.debounce((e) => {
                this.searchUsers(e.target.value);
            }, 300));
        }
        
        // Image upload
        if (this.ui.elements.imageInput) {
            this.ui.elements.imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        }
        
        // Window resize
        window.addEventListener('resize', () => this.ui.handleResize());
        
        // Image modal close
        window.addEventListener('click', (event) => {
            if (event.target === this.ui.elements.imageModal) {
                this.ui.closeImageModal();
            }
        });
    }
    
    // Load initial data
    async loadInitialData() {
        try {
            await Promise.all([
                this.loadConversations(),
                this.loadFriends(),
                this.loadFriendRequests()
            ]);
            
            // Initialize mobile tab content
            this.initializeMobileTabs();
        } catch (error) {
            console.error('Failed to load initial data:', error);
        }
    }
    
    // Initialize mobile tabs
    initializeMobileTabs() {
        // Try to restore the last selected tab, or default to conversations
        const lastTab = localStorage.getItem('activeMobileTab') || 'conversations';
        this.ui.showMobileTab(lastTab);
    }
    
    // Load conversations
    async loadConversations() {
        try {
            this.conversations = await this.api.getConversations();
            this.renderConversations();
        } catch (error) {
            console.error('Failed to load conversations:', error);
        }
    }
    
    // Load friends
    async loadFriends() {
        try {
            this.friends = await this.api.getFriends();
            this.renderFriends();
        } catch (error) {
            console.error('Failed to load friends:', error);
        }
    }
    
    // Load friend requests
    async loadFriendRequests() {
        try {
            this.friendRequests = await this.api.getFriendRequests();
            this.renderFriendRequests();
            this.updateRequestNotifications();
        } catch (error) {
            console.error('Failed to load friend requests:', error);
        }
    }
    
    // Render conversations list
    renderConversations() {
        const container = this.ui.elements.conversationsList;
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.conversations.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No conversations yet</div>';
        } else {
            this.conversations.forEach(conversation => {
                const convDiv = this.createConversationElement(conversation);
                container.appendChild(convDiv);
            });
        }
        
        // Also render mobile conversations
        this.renderMobileConversations();
    }
    
    // Render mobile conversations
    renderMobileConversations() {
        const container = document.getElementById('mobileConversationsList');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.conversations.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No conversations yet</div>';
        } else {
            this.conversations.forEach(conversation => {
                const convDiv = this.createConversationElement(conversation);
                container.appendChild(convDiv);
            });
        }
    }
    
    // Create conversation element
    createConversationElement(conversation) {
        const convDiv = document.createElement('div');
        convDiv.className = 'conversation-item';
        convDiv.onclick = (event) => this.selectConversation(conversation, event.currentTarget);
        
        const avatar = document.createElement('div');
        avatar.className = 'user-avatar';
        avatar.textContent = conversation.otherUsername.charAt(0).toUpperCase();
        
        const statusIndicator = document.createElement('div');
        statusIndicator.className = 'status-indicator online';
        avatar.appendChild(statusIndicator);
        
        const content = document.createElement('div');
        content.className = 'conversation-content';
        
        const name = document.createElement('div');
        name.className = 'conversation-name';
        name.textContent = conversation.otherUsername;
        
        const preview = document.createElement('div');
        preview.className = 'conversation-preview';
        if (conversation.lastMessage) {
            preview.textContent = conversation.lastMessage;
        } else if (conversation.messageType === 'image') {
            preview.textContent = '📷 Image';
        } else {
            preview.textContent = 'Start a conversation';
        }
        
        content.appendChild(name);
        content.appendChild(preview);
        
        convDiv.appendChild(avatar);
        convDiv.appendChild(content);
        
        return convDiv;
    }
    
    // Select conversation
    async selectConversation(conversation, element) {
        // Remove active class from all conversations
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Add active class to selected conversation
        if (element) {
            element.classList.add('active');
        }
        
        this.currentConversation = conversation;
        this.ui.showChatInterface(conversation);
        
        // Join conversation room
        this.socket.joinConversation(conversation.id);
        
        // Load messages
        try {
            const messages = await this.api.getMessages(conversation.id);
            this.ui.clearMessages();
            messages.forEach(message => {
                const isOwn = message.user_id === this.currentUser.id;
                this.ui.addMessage(message, isOwn);
            });
        } catch (error) {
            console.error('Failed to load messages:', error);
        }
    }
    
    // Send message
    async sendMessage() {
        const messageInput = this.ui.elements.messageInput;
        if (!messageInput || !this.currentConversation) return;
        
        const message = messageInput.value.trim();
        if (!message) return;
        
        try {
            // Send via Socket.IO
            this.socket.sendMessage(this.currentConversation.id, message);
            
            // Clear input
            messageInput.value = '';
            
            // Stop typing indicator
            this.sendTypingIndicator(false);
        } catch (error) {
            console.error('Failed to send message:', error);
            Utils.showNotification('Failed to send message', 'error');
        }
    }
    
    // Send typing indicator
    sendTypingIndicator(isTyping) {
        if (this.currentConversation) {
            this.socket.sendTyping(this.currentConversation.id, isTyping);
        }
    }
    
    // Handle image upload
    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file || !this.currentConversation) return;
        
        try {
            console.log('Uploading image:', file.name);
            const result = await this.api.uploadImage(file);
            console.log('Upload result:', result);
            
            if (result.success && result.file) {
                // Construct the file path for display
                const filePath = `/uploads/${result.file.filename}`;
                console.log('Sending image with path:', filePath);
                
                this.socket.sendImage(this.currentConversation.id, {
                    filePath: filePath,
                    fileName: result.file.originalName || file.name
                });
            } else {
                throw new Error('Upload failed or invalid response');
            }
        } catch (error) {
            console.error('Failed to upload image:', error);
            Utils.showNotification('Failed to upload image: ' + error.message, 'error');
        }
        
        // Clear input
        event.target.value = '';
    }
    
    // Search users
    async searchUsers(query) {
        console.log('Searching for:', query);
        if (query.length < 1) {
            console.log('Empty query, loading conversations');
            this.loadConversations();
            return;
        }
        
        try {
            console.log('Making API call to search users...');
            const users = await this.api.searchUsers(query);
            console.log('Search results:', users);
            this.renderSearchResults(users);
        } catch (error) {
            console.error('Search failed:', error);
            Utils.showNotification('Search failed: ' + error.message, 'error');
        }
    }
    
    // Render search results
    renderSearchResults(users) {
        console.log('Rendering search results for users:', users);
        const container = this.ui.elements.conversationsList;
        if (!container) {
            console.error('Conversations list container not found!');
            return;
        }
        
        console.log('Container found, clearing and adding search results header');
        container.innerHTML = '<div style="padding: 1rem; border-bottom: 1px solid #e9ecef; background: #f8f9fa;"><h4>Search Results</h4></div>';
        
        users.forEach(user => {
            const userDiv = document.createElement('div');
            userDiv.className = 'conversation-item';
            
            const avatar = document.createElement('div');
            avatar.className = 'user-avatar';
            avatar.textContent = user.username.charAt(0).toUpperCase();
            
            const content = document.createElement('div');
            content.className = 'user-content';
            
            const name = document.createElement('div');
            name.className = 'user-name';
            name.textContent = user.username;
            
            const preview = document.createElement('div');
            preview.className = 'user-preview';
            
            // Check if friend request already sent
            const isRequestSent = this.pendingRequests.some(req => req.toUserId === user.id);
            const isFriend = this.friends.some(friend => friend.id === user.id);
            
            if (isFriend) {
                preview.textContent = 'Already friends';
            } else if (isRequestSent) {
                preview.textContent = 'Request sent';
            } else {
                preview.textContent = 'Click to send friend request';
                userDiv.onclick = () => this.sendFriendRequest(user);
            }
            
            content.appendChild(name);
            content.appendChild(preview);
            
            userDiv.appendChild(avatar);
            userDiv.appendChild(content);
            container.appendChild(userDiv);
        });
        
        if (users.length === 0) {
            const noResults = document.createElement('div');
            noResults.style.padding = '1rem';
            noResults.style.textAlign = 'center';
            noResults.style.color = '#6c757d';
            noResults.textContent = 'No users found';
            container.appendChild(noResults);
        }
    }
    
    // Send friend request
    async sendFriendRequest(user) {
        try {
            const result = await this.api.sendFriendRequest(user.id);
            
            if (result.success) {
                this.pendingRequests.push({
                    toUserId: user.id,
                    toUsername: user.username
                });
                Utils.showNotification(`Friend request sent to ${user.username}`, 'success');
                this.searchUsers(this.ui.elements.userSearch.value);
            } else {
                Utils.showNotification(result.error || 'Failed to send friend request', 'error');
            }
        } catch (error) {
            console.error('Failed to send friend request:', error);
            Utils.showNotification('Failed to send friend request', 'error');
        }
    }
    
    // Socket event handlers
    handleNewMessage(message) {
        console.log('Handling new message:', message);
        const isOwn = message.user_id === this.currentUser.id;
        console.log('Is own message:', isOwn);
        this.ui.addMessage(message, isOwn);
    }
    
    handleConversationJoined(data) {
        console.log('Joined conversation:', data);
    }
    
    handleUserTyping(data) {
        if (data.isTyping) {
            this.ui.showTypingIndicator(data.username);
        } else {
            this.ui.hideTypingIndicator();
        }
    }
    
    handleFriendRequestReceived(data) {
        Utils.showNotification(`Friend request from ${data.fromUsername}`, 'info');
        this.loadFriendRequests();
        this.updateRequestNotifications();
    }
    
    handleFriendRequestAccepted(data) {
        Utils.showNotification(`Friend request accepted by ${data.fromUsername}`, 'success');
        this.loadFriends();
        this.loadFriendRequests();
    }
    
    handleFriendRequestDeclined(data) {
        this.loadFriendRequests();
    }
    
    // Setup socket event handlers
    setupSocketHandlers() {
        this.socket.on('new_message', this.handleNewMessage);
        this.socket.on('conversation_joined', this.handleConversationJoined);
        this.socket.on('user_typing', this.handleUserTyping);
        this.socket.on('friend_request_received', this.handleFriendRequestReceived);
        this.socket.on('friend_request_accepted', this.handleFriendRequestAccepted);
        this.socket.on('friend_request_declined', this.handleFriendRequestDeclined);
    }
    
    // Render friends list
    renderFriends() {
        const container = this.ui.elements.friendsList;
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.friends.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No friends yet</div>';
        } else {
            this.friends.forEach(friend => {
                const friendDiv = document.createElement('div');
                friendDiv.className = 'conversation-item';
                friendDiv.onclick = (event) => this.startConversationWithFriend(friend, event);
                
                const avatar = document.createElement('div');
                avatar.className = 'user-avatar';
                avatar.textContent = friend.username.charAt(0).toUpperCase();
                
                const content = document.createElement('div');
                content.className = 'conversation-content';
                
                const name = document.createElement('div');
                name.className = 'conversation-name';
                name.textContent = friend.username;
                
                const preview = document.createElement('div');
                preview.className = 'conversation-preview';
                preview.textContent = 'Click to start conversation';
                
                content.appendChild(name);
                content.appendChild(preview);
                
                friendDiv.appendChild(avatar);
                friendDiv.appendChild(content);
                container.appendChild(friendDiv);
            });
        }
        
        // Also render mobile friends
        this.renderMobileFriends();
    }
    
    // Render mobile friends
    renderMobileFriends() {
        const container = document.getElementById('mobileFriendsList');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.friends.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No friends yet</div>';
        } else {
            this.friends.forEach(friend => {
                const friendDiv = document.createElement('div');
                friendDiv.className = 'conversation-item';
                friendDiv.onclick = (event) => this.startConversationWithFriend(friend, event);
                
                const avatar = document.createElement('div');
                avatar.className = 'user-avatar';
                avatar.textContent = friend.username.charAt(0).toUpperCase();
                
                const content = document.createElement('div');
                content.className = 'conversation-content';
                
                const name = document.createElement('div');
                name.className = 'conversation-name';
                name.textContent = friend.username;
                
                const preview = document.createElement('div');
                preview.className = 'conversation-preview';
                preview.textContent = 'Click to start conversation';
                
                content.appendChild(name);
                content.appendChild(preview);
                
                friendDiv.appendChild(avatar);
                friendDiv.appendChild(content);
                container.appendChild(friendDiv);
            });
        }
    }
    
    // Start conversation with friend
    async startConversationWithFriend(friend, event) {
        try {
            const conversation = await this.api.getConversation(friend.id);
            this.selectConversation(conversation, event ? event.currentTarget : null);
        } catch (error) {
            console.error('Failed to start conversation:', error);
            Utils.showNotification('Failed to start conversation', 'error');
        }
    }
    
    // Render friend requests
    renderFriendRequests() {
        const container = this.ui.elements.requestsList;
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.friendRequests.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No pending requests</div>';
        } else {
            this.friendRequests.forEach(request => {
                const requestDiv = document.createElement('div');
                requestDiv.className = 'conversation-item';
                
                const avatar = document.createElement('div');
                avatar.className = 'user-avatar';
                avatar.textContent = request.fromUsername.charAt(0).toUpperCase();
                
                const content = document.createElement('div');
                content.className = 'conversation-content';
                
                const name = document.createElement('div');
                name.className = 'conversation-name';
                name.textContent = request.fromUsername;
                
                const actions = document.createElement('div');
                actions.className = 'request-actions';
                
                const acceptBtn = document.createElement('button');
                acceptBtn.className = 'btn btn-sm btn-success';
                acceptBtn.textContent = 'Accept';
                acceptBtn.onclick = () => this.acceptFriendRequest(request.id);
                
                const declineBtn = document.createElement('button');
                declineBtn.className = 'btn btn-sm btn-danger';
                declineBtn.textContent = 'Decline';
                declineBtn.onclick = () => this.declineFriendRequest(request.id);
                
                actions.appendChild(acceptBtn);
                actions.appendChild(declineBtn);
                
                content.appendChild(name);
                content.appendChild(actions);
                
                requestDiv.appendChild(avatar);
                requestDiv.appendChild(content);
                container.appendChild(requestDiv);
            });
        }
        
        // Also render mobile requests
        this.renderMobileRequests();
    }
    
    // Render mobile requests
    renderMobileRequests() {
        const container = document.getElementById('mobileRequestsList');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.friendRequests.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: #6c757d;">No pending requests</div>';
        } else {
            this.friendRequests.forEach(request => {
                const requestDiv = document.createElement('div');
                requestDiv.className = 'conversation-item';
                
                const avatar = document.createElement('div');
                avatar.className = 'user-avatar';
                avatar.textContent = request.fromUsername.charAt(0).toUpperCase();
                
                const content = document.createElement('div');
                content.className = 'conversation-content';
                
                const name = document.createElement('div');
                name.className = 'conversation-name';
                name.textContent = request.fromUsername;
                
                const actions = document.createElement('div');
                actions.className = 'request-actions';
                
                const acceptBtn = document.createElement('button');
                acceptBtn.className = 'btn btn-sm btn-success';
                acceptBtn.textContent = 'Accept';
                acceptBtn.onclick = () => this.acceptFriendRequest(request.id);
                
                const declineBtn = document.createElement('button');
                declineBtn.className = 'btn btn-sm btn-danger';
                declineBtn.textContent = 'Decline';
                declineBtn.onclick = () => this.declineFriendRequest(request.id);
                
                actions.appendChild(acceptBtn);
                actions.appendChild(declineBtn);
                
                content.appendChild(name);
                content.appendChild(actions);
                
                requestDiv.appendChild(avatar);
                requestDiv.appendChild(content);
                container.appendChild(requestDiv);
            });
        }
    }
    
    // Update request notifications
    updateRequestNotifications() {
        const hasRequests = this.friendRequests.length > 0;
        
        // Update sidebar notification dot
        const sidebarDot = document.getElementById('sidebarRequestDot');
        if (sidebarDot) {
            sidebarDot.style.display = hasRequests ? 'block' : 'none';
        }
        
        // Update mobile notification dot
        const mobileDot = document.getElementById('mobileRequestDot');
        if (mobileDot) {
            mobileDot.style.display = hasRequests ? 'block' : 'none';
        }
    }
    
    // Accept friend request
    async acceptFriendRequest(requestId) {
        try {
            const result = await this.api.acceptFriendRequest(requestId);
            if (result.success) {
                Utils.showNotification('Friend request accepted', 'success');
                this.loadFriends();
                this.loadFriendRequests();
            } else {
                Utils.showNotification(result.error || 'Failed to accept request', 'error');
            }
        } catch (error) {
            console.error('Failed to accept friend request:', error);
            Utils.showNotification('Failed to accept friend request', 'error');
        }
    }
    
    // Decline friend request
    async declineFriendRequest(requestId) {
        try {
            const result = await this.api.declineFriendRequest(requestId);
            if (result.success) {
                Utils.showNotification('Friend request declined', 'info');
                this.loadFriendRequests();
            } else {
                Utils.showNotification(result.error || 'Failed to decline request', 'error');
            }
        } catch (error) {
            console.error('Failed to decline friend request:', error);
            Utils.showNotification('Failed to decline friend request', 'error');
        }
    }
}
