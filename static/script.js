document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    const uploadForm = document.getElementById('uploadForm');
    const imageInput = document.getElementById('imageInput');
    const audioInput = document.getElementById('audioInput');
    const imageCount = document.getElementById('imageCount');
    const audioCount = document.getElementById('audioCount');
    const imagePreview = document.getElementById('imagePreview');
    const audioPreview = document.getElementById('audioPreview');
    const submitBtn = document.getElementById('submitBtn');
    const submitText = document.getElementById('submitText');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const results = document.getElementById('results');
    const error = document.getElementById('error');
    const processingInfo = document.getElementById('processingInfo');
    const response = document.getElementById('response');
    const errorMessage = document.getElementById('errorMessage');

    // Track selected files
    let selectedImages = [];
    let selectedAudios = [];

    // File input handlers
    imageInput.addEventListener('change', function(e) {
        handleFileSelection(e.target.files, 'image', 5);
    });

    audioInput.addEventListener('change', function(e) {
        handleFileSelection(e.target.files, 'audio', 2);
    });

    // Handle file selection
    function handleFileSelection(files, type, maxFiles) {
        const fileArray = Array.from(files);
        
        if (fileArray.length > maxFiles) {
            showError(`Maximum ${maxFiles} ${type} files allowed`);
            return;
        }

        if (type === 'image') {
            selectedImages = fileArray;
            updateFileDisplay(selectedImages, imageCount, imagePreview, 'image');
        } else {
            selectedAudios = fileArray;
            updateFileDisplay(selectedAudios, audioCount, audioPreview, 'audio');
        }
    }

    // Update file display
    function updateFileDisplay(files, countElement, previewElement, type) {
        // Update count
        if (files.length === 0) {
            countElement.textContent = 'No files selected';
        } else if (files.length === 1) {
            countElement.textContent = '1 file selected';
        } else {
            countElement.textContent = `${files.length} files selected`;
        }

        // Update preview
        previewElement.innerHTML = '';
        files.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            
            const icon = type === 'image' ? '🖼️' : '🎵';
            fileItem.innerHTML = `
                <span>${icon} ${file.name}</span>
                <button type="button" class="remove-file" onclick="removeFile('${type}', ${index})">×</button>
            `;
            
            previewElement.appendChild(fileItem);
        });
    }

    // Remove file function (global scope)
    window.removeFile = function(type, index) {
        if (type === 'image') {
            selectedImages.splice(index, 1);
            updateFileDisplay(selectedImages, imageCount, imagePreview, 'image');
            // Update the file input
            updateFileInput(imageInput, selectedImages);
        } else {
            selectedAudios.splice(index, 1);
            updateFileDisplay(selectedAudios, audioCount, audioPreview, 'audio');
            // Update the file input
            updateFileInput(audioInput, selectedAudios);
        }
    };

    // Update file input with remaining files
    function updateFileInput(inputElement, files) {
        const dataTransfer = new DataTransfer();
        files.forEach(file => {
            dataTransfer.items.add(file);
        });
        inputElement.files = dataTransfer.files;
    }

    // Form submission handler
    uploadForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Hide previous results/errors
        hideResults();
        hideError();
        
        // Validate input
        const textInput = document.getElementById('textInput').value.trim();
        if (!textInput && selectedImages.length === 0 && selectedAudios.length === 0) {
            showError('Please provide at least some text input, images, or audio files');
            return;
        }

        // Show loading state
        setLoadingState(true);

        try {
            // Create FormData
            const formData = new FormData();
            
            // Add text input
            if (textInput) {
                formData.append('text_input', textInput);
            }
            
            // Add image files
            selectedImages.forEach(file => {
                formData.append('images', file);
            });
            
            // Add audio files
            selectedAudios.forEach(file => {
                formData.append('audios', file);
            });

            // Send request
            const response_data = await fetch('/process', {
                method: 'POST',
                body: formData
            });

            const result = await response_data.json();

            if (result.success) {
                showResults(result);
            } else {
                showError(result.error || 'An unknown error occurred');
            }

        } catch (err) {
            showError(`Network error: ${err.message}`);
        } finally {
            setLoadingState(false);
        }
    });

    // Show loading state
    function setLoadingState(loading) {
        if (loading) {
            submitBtn.disabled = true;
            submitText.textContent = 'Processing...';
            loadingSpinner.classList.remove('hidden');
        } else {
            submitBtn.disabled = false;
            submitText.textContent = 'Process Content';
            loadingSpinner.classList.add('hidden');
        }
    }

    // Show results
    function showResults(result) {
        const info = result.processing_info;
        
        // Update processing info
        processingInfo.innerHTML = `
            <strong>Processing Summary:</strong><br>
            📝 Text Input: ${info.text_provided ? 'Provided' : 'Not provided'}<br>
            🖼️ Images Processed: ${info.images_processed}<br>
            🎵 Audio Files Processed: ${info.audios_processed}
        `;
        
        // Update response
        response.textContent = result.response;
        
        // Show results section
        results.classList.remove('hidden');
        
        // Scroll to results
        results.scrollIntoView({ behavior: 'smooth' });
    }

    // Show error
    function showError(message) {
        errorMessage.textContent = message;
        error.classList.remove('hidden');
        error.scrollIntoView({ behavior: 'smooth' });
    }

    // Hide results
    function hideResults() {
        results.classList.add('hidden');
    }

    // Hide error
    function hideError() {
        error.classList.add('hidden');
    }

    // File drag and drop functionality
    function setupDragAndDrop(inputElement, labelElement) {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            labelElement.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            labelElement.addEventListener(eventName, highlight, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            labelElement.addEventListener(eventName, unhighlight, false);
        });

        function highlight() {
            labelElement.classList.add('drag-over');
        }

        function unhighlight() {
            labelElement.classList.remove('drag-over');
        }

        labelElement.addEventListener('drop', handleDrop, false);

        function handleDrop(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            inputElement.files = files;
            
            // Trigger change event
            const event = new Event('change', { bubbles: true });
            inputElement.dispatchEvent(event);
        }
    }

    // Setup drag and drop for both file inputs
    setupDragAndDrop(imageInput, document.querySelector('#imageInput + .file-input-label'));
    setupDragAndDrop(audioInput, document.querySelector('#audioInput + .file-input-label'));

    // Add CSS for drag over state
    const style = document.createElement('style');
    style.textContent = `
        .file-input-label.drag-over {
            border-color: #667eea !important;
            background: #f0f0ff !important;
            transform: scale(1.02);
        }
    `;
    document.head.appendChild(style);
});