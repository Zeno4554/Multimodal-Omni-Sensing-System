class ChatInterface {
    constructor() {
        this.chatMessages = document.getElementById('chatMessages');
        this.chatForm = document.getElementById('chatForm');
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.imageInput = document.getElementById('imageInput');
        this.audioInput = document.getElementById('audioInput');
        this.imageUploadBtn = document.getElementById('imageUploadBtn');
        this.audioUploadBtn = document.getElementById('audioUploadBtn');
        this.clearFilesBtn = document.getElementById('clearFilesBtn');
        this.fileUploadArea = document.getElementById('fileUploadArea');
        this.uploadPreview = document.getElementById('uploadPreview');
        this.typingIndicator = document.getElementById('typingIndicator');
        this.clearChatBtn = document.getElementById('clearChatBtn');
        
        // Media capture elements
        this.mediaCaptureBtn = document.getElementById('mediaCaptureBtn');
        this.mediaCaptureModal = document.getElementById('mediaCaptureModal');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.cameraCaptureBtn = document.getElementById('cameraCaptureBtn');
        this.audioRecordBtn = document.getElementById('audioRecordBtn');
        this.fileUploadBtn = document.getElementById('fileUploadBtn');
        this.cameraCaptureArea = document.getElementById('cameraCaptureArea');
        this.audioRecordArea = document.getElementById('audioRecordArea');
        this.cameraVideo = document.getElementById('cameraVideo');
        this.cameraCanvas = document.getElementById('cameraCanvas');
        this.capturePhotoBtn = document.getElementById('capturePhotoBtn');
        this.switchCameraBtn = document.getElementById('switchCameraBtn');
        this.startRecordingBtn = document.getElementById('startRecordingBtn');
        this.stopRecordingBtn = document.getElementById('stopRecordingBtn');
        this.recordingTimer = document.getElementById('recordingTimer');
        this.recordedAudio = document.getElementById('recordedAudio');
        this.recordingVisualizer = document.getElementById('recordingVisualizer');
        
        this.selectedFiles = {
            images: [],
            audios: []
        };
        this.sessionId = null;
        this.isProcessing = false;
        
        // Media capture state
        this.mediaStream = null;
        this.currentFacingMode = 'user';
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.recordingStartTime = null;
        this.recordingTimerInterval = null;
        
        this.initializeEventListeners();
        this.setupAutoResize();
    }
    
    initializeEventListeners() {
        // Form submission
        this.chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Message input
        this.messageInput.addEventListener('input', () => this.handleInputChange());
        this.messageInput.addEventListener('keydown', (e) => this.handleKeyDown(e));
        
        // File upload buttons
        this.imageUploadBtn.addEventListener('click', () => this.imageInput.click());
        this.audioUploadBtn.addEventListener('click', () => this.audioInput.click());
        this.clearFilesBtn.addEventListener('click', () => this.clearFiles());
        
        // File inputs
        this.imageInput.addEventListener('change', (e) => this.handleFileSelection(e, 'images'));
        this.audioInput.addEventListener('change', (e) => this.handleFileSelection(e, 'audios'));
        
        // Clear chat
        this.clearChatBtn.addEventListener('click', () => this.clearChat());
        
        // Media capture
        this.mediaCaptureBtn.addEventListener('click', () => this.openMediaCaptureModal());
        this.closeModalBtn.addEventListener('click', () => this.closeMediaCaptureModal());
        this.cameraCaptureBtn.addEventListener('click', () => this.showCameraCapture());
        this.audioRecordBtn.addEventListener('click', () => this.showAudioRecording());
        this.fileUploadBtn.addEventListener('click', () => this.showFileUpload());
        this.capturePhotoBtn.addEventListener('click', () => this.capturePhoto());
        this.switchCameraBtn.addEventListener('click', () => this.switchCamera());
        this.startRecordingBtn.addEventListener('click', () => this.startRecording());
        this.stopRecordingBtn.addEventListener('click', () => this.stopRecording());
        
        // Close modal when clicking outside
        this.mediaCaptureModal.addEventListener('click', (e) => {
            if (e.target === this.mediaCaptureModal) {
                this.closeMediaCaptureModal();
            }
        });
        
        // Drag and drop
        this.setupDragAndDrop();
    }
    
    setupAutoResize() {
        this.messageInput.addEventListener('input', () => {
            this.messageInput.style.height = 'auto';
            this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 120) + 'px';
        });
    }
    
    handleInputChange() {
        const hasText = this.messageInput.value.trim().length > 0;
        const hasFiles = this.selectedFiles.images.length > 0 || this.selectedFiles.audios.length > 0;
        this.sendBtn.disabled = !(hasText || hasFiles) || this.isProcessing;
    }
    
    handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!this.sendBtn.disabled) {
                this.handleSubmit(e);
            }
        }
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        if (this.isProcessing) return;
        
        const message = this.messageInput.value.trim();
        const hasFiles = this.selectedFiles.images.length > 0 || this.selectedFiles.audios.length > 0;
        
        if (!message && !hasFiles) return;
        
        // Add user message to chat
        this.addMessage('user', message, this.selectedFiles);
        
        // Store files before clearing
        const filesToSend = { ...this.selectedFiles };
        
        // Clear input
        this.messageInput.value = '';
        this.messageInput.style.height = 'auto';
        this.clearFiles();
        this.handleInputChange();
        
        // Show typing indicator
        this.showTypingIndicator();
        
        try {
            this.isProcessing = true;
            const response = await this.sendMessage(message, filesToSend);
            
            // Hide typing indicator
            this.hideTypingIndicator();
            
            // Add assistant response
            this.addMessage('assistant', response.response, null, response.processing_info);
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage('assistant', `Sorry, I encountered an error: ${error.message}`, null, null, true);
        } finally {
            this.isProcessing = false;
            this.handleInputChange();
        }
    }
    
    async sendMessage(text, files) {
        const formData = new FormData();
        
        if (text) {
            formData.append('text_input', text);
        }
        
        if (this.sessionId) {
            formData.append('session_id', this.sessionId);
            }
            
            // Add image files
        files.images.forEach(file => {
                formData.append('images', file);
            });
            
            // Add audio files
        files.audios.forEach(file => {
                formData.append('audios', file);
            });

        const response = await fetch('/chat', {
                method: 'POST',
                body: formData
            });

        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Unknown error occurred');
        }
        
        // Store session ID for future requests
        if (result.session_id) {
            this.sessionId = result.session_id;
        }
        
        return result;
    }
    
    addMessage(role, text, files = null, processingInfo = null, isError = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = role === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        const content = document.createElement('div');
        content.className = 'message-content';
        
        if (isError) {
            content.style.background = '#ffebee';
            content.style.color = '#d32f2f';
            content.style.border = '1px solid #ffcdd2';
        }
        
        const textDiv = document.createElement('div');
        textDiv.className = 'message-text';
        
        if (text) {
            textDiv.innerHTML = this.formatMessage(text);
        }
        
        content.appendChild(textDiv);
        
        // Add file previews if present
        if (files && (files.images.length > 0 || files.audios.length > 0)) {
            const filePreview = this.createFilePreview(files);
            content.appendChild(filePreview);
        }
        
        // Add processing info if present
        if (processingInfo) {
            const infoDiv = this.createProcessingInfo(processingInfo);
            content.appendChild(infoDiv);
        }
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        
        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }
    
    formatMessage(text) {
        // Convert line breaks to HTML
        return text.replace(/\n/g, '<br>');
    }
    
    createFilePreview(files) {
        const previewDiv = document.createElement('div');
        previewDiv.className = 'file-preview-message';
        
        [...files.images, ...files.audios].forEach(file => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item-message';
            
            const icon = file.type.startsWith('image/') ? '🖼️' : '🎵';
            fileItem.innerHTML = `${icon} ${file.name}`;
            
            previewDiv.appendChild(fileItem);
        });
        
        return previewDiv;
    }
    
    createProcessingInfo(info) {
        const infoDiv = document.createElement('div');
        infoDiv.className = 'processing-info';
        infoDiv.style.cssText = `
            margin-top: 0.5rem;
            padding: 0.5rem;
            background: rgba(0, 0, 0, 0.05);
            border-radius: 8px;
            font-size: 0.8rem;
            color: #666;
        `;
        
        const details = [];
        if (info.text_provided) details.push('📝 Text provided');
        if (info.images_processed > 0) details.push(`🖼️ ${info.images_processed} image(s)`);
        if (info.audios_processed > 0) details.push(`🎵 ${info.audios_processed} audio file(s)`);
        
        infoDiv.textContent = `Processed: ${details.join(', ')}`;
        return infoDiv;
    }
    
    handleFileSelection(e, type) {
        const files = Array.from(e.target.files);
        const maxFiles = type === 'images' ? 5 : 2;
        
        if (files.length > maxFiles) {
            this.addMessage('assistant', `Maximum ${maxFiles} ${type} files allowed. Please select fewer files.`, null, null, true);
            return;
        }
        
        this.selectedFiles[type] = files;
        this.updateFilePreview();
        this.toggleFileUploadArea();
        this.handleInputChange();
    }
    
    updateFilePreview() {
        this.uploadPreview.innerHTML = '';
        
        const allFiles = [...this.selectedFiles.images, ...this.selectedFiles.audios];
        
        allFiles.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-preview-item';
            
            const icon = file.type.startsWith('image/') ? '🖼️' : '🎵';
            fileItem.innerHTML = `
                ${icon} ${file.name}
                <button type="button" class="remove-file" onclick="chatInterface.removeFile(${index})">×</button>
            `;
            
            this.uploadPreview.appendChild(fileItem);
        });
    }
    
    removeFile(index) {
        const allFiles = [...this.selectedFiles.images, ...this.selectedFiles.audios];
        const fileToRemove = allFiles[index];
        
        if (fileToRemove.type.startsWith('image/')) {
            const imageIndex = this.selectedFiles.images.indexOf(fileToRemove);
            this.selectedFiles.images.splice(imageIndex, 1);
        } else {
            const audioIndex = this.selectedFiles.audios.indexOf(fileToRemove);
            this.selectedFiles.audios.splice(audioIndex, 1);
        }
        
        this.updateFilePreview();
        this.toggleFileUploadArea();
        this.handleInputChange();
    }
    
    clearFiles() {
        this.selectedFiles = { images: [], audios: [] };
        this.imageInput.value = '';
        this.audioInput.value = '';
        this.updateFilePreview();
        this.toggleFileUploadArea();
        this.handleInputChange();
    }
    
    toggleFileUploadArea() {
        const hasFiles = this.selectedFiles.images.length > 0 || this.selectedFiles.audios.length > 0;
        
        if (hasFiles) {
            this.fileUploadArea.classList.add('active');
            this.clearFilesBtn.style.display = 'flex';
        } else {
            this.fileUploadArea.classList.remove('active');
            this.clearFilesBtn.style.display = 'none';
        }
    }
    
    setupDragAndDrop() {
        const dropZone = this.chatInputContainer;
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => this.highlight(dropZone), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => this.unhighlight(dropZone), false);
        });
        
        dropZone.addEventListener('drop', (e) => this.handleDrop(e), false);
    }
    
    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    highlight(element) {
        element.style.background = '#f0f0ff';
        element.style.borderColor = '#667eea';
    }
    
    unhighlight(element) {
        element.style.background = '';
        element.style.borderColor = '';
    }
    
    handleDrop(e) {
        const dt = e.dataTransfer;
        const files = Array.from(dt.files);
        
        const images = files.filter(file => file.type.startsWith('image/'));
        const audios = files.filter(file => file.type.startsWith('audio/'));
        
        if (images.length > 0) {
            this.selectedFiles.images = [...this.selectedFiles.images, ...images].slice(0, 5);
        }
        
        if (audios.length > 0) {
            this.selectedFiles.audios = [...this.selectedFiles.audios, ...audios].slice(0, 2);
        }
        
        this.updateFilePreview();
        this.toggleFileUploadArea();
        this.handleInputChange();
    }
    
    showTypingIndicator() {
        this.typingIndicator.classList.add('active');
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        this.typingIndicator.classList.remove('active');
    }
    
    scrollToBottom() {
        setTimeout(() => {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }, 100);
    }
    
    clearChat() {
        // Keep only the welcome message
        const welcomeMessage = this.chatMessages.querySelector('.welcome-message');
        this.chatMessages.innerHTML = '';
        if (welcomeMessage) {
            this.chatMessages.appendChild(welcomeMessage);
        }
        
        // Clear session
        this.sessionId = null;
        this.clearFiles();
    }
    
    // Media Capture Methods
    openMediaCaptureModal() {
        this.mediaCaptureModal.classList.add('active');
        this.hideAllCaptureAreas();
    }
    
    closeMediaCaptureModal() {
        this.mediaCaptureModal.classList.remove('active');
        this.hideAllCaptureAreas();
        this.stopCamera();
        this.stopRecording();
    }
    
    hideAllCaptureAreas() {
        this.cameraCaptureArea.style.display = 'none';
        this.audioRecordArea.style.display = 'none';
    }
    
    showCameraCapture() {
        this.hideAllCaptureAreas();
        this.cameraCaptureArea.style.display = 'block';
        this.startCamera();
    }
    
    showAudioRecording() {
        this.hideAllCaptureAreas();
        this.audioRecordArea.style.display = 'block';
    }
    
    showFileUpload() {
        this.closeMediaCaptureModal();
        // Trigger the existing file upload functionality
        this.imageUploadBtn.click();
    }
    
    async startCamera() {
        try {
            if (this.mediaStream) {
                this.stopCamera();
            }
            
            const constraints = {
                video: {
                    facingMode: this.currentFacingMode,
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
            };
            
            this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            this.cameraVideo.srcObject = this.mediaStream;
        } catch (error) {
            console.error('Error accessing camera:', error);
            this.addMessage('assistant', 'Unable to access camera. Please check permissions.', null, null, true);
        }
    }
    
    stopCamera() {
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
    }
    
    switchCamera() {
        this.currentFacingMode = this.currentFacingMode === 'user' ? 'environment' : 'user';
        this.startCamera();
    }
    
    capturePhoto() {
        const canvas = this.cameraCanvas;
        const video = this.cameraVideo;
        const context = canvas.getContext('2d');
        
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);
        
        canvas.toBlob((blob) => {
            const file = new File([blob], `camera_photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
            this.selectedFiles.images.push(file);
            this.updateFilePreview();
            this.toggleFileUploadArea();
            this.handleInputChange();
            this.closeMediaCaptureModal();
        }, 'image/jpeg', 0.8);
    }
    
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.recordedChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
                const file = new File([blob], `recording_${Date.now()}.webm`, { type: 'audio/webm' });
                this.selectedFiles.audios.push(file);
                this.updateFilePreview();
                this.toggleFileUploadArea();
                this.handleInputChange();
                this.closeMediaCaptureModal();
            };
            
            this.mediaRecorder.start();
            this.recordingStartTime = Date.now();
            this.startRecordingTimer();
            
            this.startRecordingBtn.style.display = 'none';
            this.stopRecordingBtn.style.display = 'flex';
            this.recordingVisualizer.style.display = 'flex';
            
        } catch (error) {
            console.error('Error starting recording:', error);
            this.addMessage('assistant', 'Unable to access microphone. Please check permissions.', null, null, true);
        }
    }
    
    stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
            this.stopRecordingTimer();
            
            this.startRecordingBtn.style.display = 'flex';
            this.stopRecordingBtn.style.display = 'none';
            this.recordingVisualizer.style.display = 'none';
            this.recordingTimer.textContent = '00:00';
        }
    }
    
    startRecordingTimer() {
        this.recordingTimerInterval = setInterval(() => {
            const elapsed = Date.now() - this.recordingStartTime;
            const minutes = Math.floor(elapsed / 60000);
            const seconds = Math.floor((elapsed % 60000) / 1000);
            this.recordingTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }, 1000);
    }
    
    stopRecordingTimer() {
        if (this.recordingTimerInterval) {
            clearInterval(this.recordingTimerInterval);
            this.recordingTimerInterval = null;
        }
    }
}

// Initialize chat interface when DOM is loaded
let chatInterface;
document.addEventListener('DOMContentLoaded', function() {
    chatInterface = new ChatInterface();
});

// Make removeFile globally accessible
window.removeFile = function(index) {
    if (chatInterface) {
        chatInterface.removeFile(index);
    }
};