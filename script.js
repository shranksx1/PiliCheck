document.addEventListener('DOMContentLoaded', () => {
    console.log("PiliCheck Prototype Loaded!");

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(error => {
                console.error('Service worker registration failed:', error);
            });
        });
    }
    
    // Screens
    const introScreen = document.getElementById('introScreen');
    const captureScreen = document.getElementById('captureScreen');
    const reviewScreen = document.getElementById('reviewScreen');
    
    // Buttons
    const continueBtn = document.getElementById('continueBtn');
    const backToIntro = document.getElementById('backToIntro');
    const captureBtn = document.getElementById('captureBtn');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileInput = document.getElementById('fileInput');
    const backToCapture = document.getElementById('backToCapture');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const diseaseName = document.querySelector('.disease-name');
    const healthyBar = document.getElementById('healthyBar');
    const diseaseBar = document.getElementById('diseaseBar');
    const healthyValue = document.getElementById('healthyValue');
    const diseaseValue = document.getElementById('diseaseValue');
    const modelUrl = 'https://teachablemachine.withgoogle.com/models/RVF7Q5aIZ/';
    let model = null;
    
    // ===== Floating Leaf Particles =====
    const particleField = document.getElementById('particleField');
    const leafEmojis = ['🍃', '🌿', '🍀', '🌱', '✨'];
    
    function createParticles() {
        for (let i = 0; i < 12; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.textContent = leafEmojis[Math.floor(Math.random() * leafEmojis.length)];
            particle.style.left = Math.random() * 100 + '%';
            particle.style.fontSize = (14 + Math.random() * 20) + 'px';
            particle.style.animationDuration = (8 + Math.random() * 10) + 's';
            particle.style.animationDelay = (Math.random() * 8) + 's';
            particleField.appendChild(particle);
        }
    }
    createParticles();

    // ===== Confetti Burst =====
    const confettiColors = ['#34c759', '#8bb0ff', '#ff3344', '#ffd700', '#ff8c94', '#7be495'];
    
    function burstConfetti(x, y) {
        const container = document.querySelector('.app-container');
        for (let i = 0; i < 20; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.left = x + 'px';
            piece.style.top = y + 'px';
            piece.style.background = confettiColors[Math.floor(Math.random() * confettiColors.length)];
            piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            piece.style.width = (6 + Math.random() * 8) + 'px';
            piece.style.height = (6 + Math.random() * 8) + 'px';
            piece.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
            piece.style.setProperty('--dy', (Math.random() * 200 - 100) + 'px');
            piece.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
            piece.style.animationDelay = (Math.random() * 0.2) + 's';
            container.appendChild(piece);
            setTimeout(() => piece.remove(), 2000);
        }
    }

    // ===== Count-Up Animation =====
    function animateCountUp(element, target, duration = 1200) {
        const start = 0;
        const startTime = performance.now();
        
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            const current = Math.round(start + (target - start) * eased);
            element.textContent = current + ' %';
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }
        requestAnimationFrame(update);
    }

    // ===== Animate Stats & Progress Bars =====
    function animateStats() {
        const healthyTarget = parseInt(healthyBar.dataset.value);
        const diseaseTarget = parseInt(diseaseBar.dataset.value);
        
        // Reset bars
        healthyBar.style.width = '0%';
        diseaseBar.style.width = '0%';
        
        // Animate bars with delay
        setTimeout(() => {
            healthyBar.style.width = healthyTarget + '%';
        }, 300);
        setTimeout(() => {
            diseaseBar.style.width = diseaseTarget + '%';
        }, 500);
        
        // Animate count-up values
        setTimeout(() => animateCountUp(healthyValue, healthyTarget), 300);
        setTimeout(() => animateCountUp(diseaseValue, diseaseTarget), 500);
    }

    async function classifyImage(input) {
        if (!model) {
            model = await tmImage.load(modelUrl + 'model.json', modelUrl + 'metadata.json');
        }

        const predictions = await model.predict(input);
        const healthyPrediction = predictions.find(({ className }) => className.toLowerCase().includes('healthy'));
        const diseasedPrediction = predictions.find(({ className }) => className.toLowerCase().includes('diseased'));
        const randomPrediction = predictions.find(({ className }) => className.toLowerCase().includes('random'));

        if (!healthyPrediction || !diseasedPrediction || !randomPrediction) {
            throw new Error('The model did not return all expected classes.');
        }

        const healthyPercent = Math.round(healthyPrediction.probability * 100);
        const diseasedPercent = Math.round(diseasedPrediction.probability * 100);
        const randomPercent = Math.round(randomPrediction.probability * 100);
        const isInvalidPicture = randomPercent >= healthyPercent && randomPercent >= diseasedPercent;
        healthyBar.dataset.value = isInvalidPicture ? 0 : healthyPercent;
        diseaseBar.dataset.value = isInvalidPicture ? 0 : diseasedPercent;
        healthyValue.textContent = '0 %';
        diseaseValue.textContent = '0 %';
        diseaseName.textContent = isInvalidPicture
            ? 'Invalid Picture'
            : diseasedPercent >= healthyPercent ? 'Diseased' : 'Healthy';
        diseaseName.classList.toggle('invalid-picture', isInvalidPicture);
    }

    async function showReview(input) {
        loadingOverlay.classList.add('active');

        try {
            await classifyImage(input);
            stopCamera();
            captureScreen.classList.add('hidden');
            reviewScreen.classList.remove('hidden');
            animateStats();
        } catch (error) {
            console.error('Unable to classify image:', error);
            alert('The image could not be analyzed. Please try again.');
        } finally {
            loadingOverlay.classList.remove('active');
        }
    }

    // ===== Screen Enter Animation =====
    function animateScreenEnter(screen) {
        screen.classList.remove('entering');
        void screen.offsetWidth; // Force reflow to restart animation
        screen.classList.add('entering');
    }

    // Helper function to trigger loading animation before switching screens
    function triggerLoadingAndSwitch(callback) {
        loadingOverlay.classList.add('active');
        setTimeout(() => {
            callback();
            loadingOverlay.classList.remove('active');
        }, 150); // Almost instant switch, zero lag/bugging
    }

    // Elements for Camera
    const cameraFeed = document.getElementById('cameraFeed');
    const captureCanvas = document.getElementById('captureCanvas');
    const capturedImage = document.getElementById('capturedImage');
    let streamActive = null;

    // Start Camera Feed
    async function startCamera() {
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                streamActive = await navigator.mediaDevices.getUserMedia({
                    video: { 
                        facingMode: 'environment',
                        width: { ideal: 720 },
                        height: { ideal: 1280 }
                    },
                    audio: false
                });
                cameraFeed.srcObject = streamActive;
            }
        } catch (err) {
            console.error("Camera access denied or unavailable: ", err);
        }
    }

    function stopCamera() {
        if (streamActive) {
            streamActive.getTracks().forEach(track => track.stop());
            streamActive = null;
        }
    }

    function loadImage(source) {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('The selected file is not a readable image.'));
            image.src = source;
        });
    }

    cameraFeed.addEventListener('loadedmetadata', () => {
        cameraFeed.play().catch(e => console.error("Error playing video:", e));
    });

    // Navigation: Intro -> Capture Screen
    continueBtn.addEventListener('click', () => {
        introScreen.classList.add('hidden');
        captureScreen.classList.remove('hidden');
        startCamera();
    });

    // Navigation: Capture Screen -> Intro Screen
    backToIntro.addEventListener('click', () => {
        stopCamera();
        captureScreen.classList.add('hidden');
        introScreen.classList.remove('hidden');
    });

    // Navigation & Capture logic
    captureBtn.addEventListener('click', async () => {
        if (cameraFeed.srcObject && cameraFeed.readyState >= 2) {
            const context = captureCanvas.getContext('2d');
            captureCanvas.width = cameraFeed.videoWidth;
            captureCanvas.height = cameraFeed.videoHeight;
            context.drawImage(cameraFeed, 0, 0, captureCanvas.width, captureCanvas.height);
            
            const imageDataUrl = captureCanvas.toDataURL('image/png', 1.0);
            capturedImage.src = imageDataUrl;
            capturedImage.style.display = 'block';
            await showReview(captureCanvas);
            return;
        }

        alert('Camera is not ready yet. Please try again.');
    });

    // Handle Upload Logic
    uploadBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async function(event) {
                try {
                    const image = await loadImage(event.target.result);
                    capturedImage.src = image.src;
                    capturedImage.style.display = 'block';
                    await showReview(image);
                } catch (error) {
                    console.error('Unable to read uploaded image:', error);
                    alert('The selected file is not a readable image. Please try another one.');
                }
            };
            reader.readAsDataURL(file);
        }
        fileInput.value = '';
    });
    
    backToCapture.addEventListener('click', () => {
        reviewScreen.classList.add('hidden');
        captureScreen.classList.remove('hidden');
        startCamera();
        
        if (bottomCard.classList.contains('expanded')) {
            bottomCard.classList.remove('expanded');
            openBadge.textContent = 'OPEN';
        }
    });

    // Bottom Card Logic
    const bottomCard = document.getElementById('bottomCard');
    const openBadge = document.getElementById('openBadge');
    
    bottomCard.addEventListener('click', () => {
        bottomCard.classList.toggle('expanded');
        
        if (bottomCard.classList.contains('expanded')) {
            openBadge.textContent = 'CLOSE';
        } else {
            openBadge.textContent = 'OPEN';
        }
    });
});