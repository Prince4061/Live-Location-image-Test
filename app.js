const video = document.getElementById('camera-stream');
const canvas = document.getElementById('capture-canvas');
const captureBtn = document.getElementById('capture-btn');
const downloadBtn = document.getElementById('download-btn');
const retakeBtn = document.getElementById('retake-btn');
const resultContainer = document.getElementById('result-container');
const photoPreview = document.getElementById('photo-preview');
const coordDisplay = document.getElementById('coord-display');
const timeDisplay = document.getElementById('time-display');
const locationStatus = document.getElementById('location-status');
const settingsPanel = document.getElementById('settings-panel');
const toggleSettingsBtn = document.getElementById('toggle-settings');
const webhookUrlInput = document.getElementById('webhook-url');
const sendWebhookBtn = document.getElementById('send-webhook-btn');

let currentCoords = { lat: null, lon: null };

// Settings Local Storage
webhookUrlInput.value = localStorage.getItem('geocam_webhook_url') || '';
webhookUrlInput.addEventListener('change', (e) => {
    localStorage.setItem('geocam_webhook_url', e.target.value);
});

toggleSettingsBtn.addEventListener('click', () => {
    settingsPanel.classList.toggle('hidden');
});

// Initialize Camera
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' }, 
            audio: false 
        });
        video.srcObject = stream;
    } catch (err) {
        console.error("Camera access error:", err);
        locationStatus.textContent = "Error: Camera access denied.";
    }
}

// Watch Location
function initLocation() {
    if (!navigator.geolocation) {
        locationStatus.textContent = "Geolocation not supported.";
        return;
    }

    navigator.geolocation.watchPosition(
        (position) => {
            currentCoords.lat = position.coords.latitude.toFixed(6);
            currentCoords.lon = position.coords.longitude.toFixed(6);
            updateOverlayText();
            locationStatus.textContent = "Location fixed ✅";
        },
        (err) => {
            console.error("Location error:", err);
            locationStatus.textContent = "Error: Location access denied.";
        },
        { enableHighAccuracy: true }
    );
}

function updateOverlayText() {
    coordDisplay.textContent = `Lat: ${currentCoords.lat}, Lon: ${currentCoords.lon}`;
}

// Update time every second
setInterval(() => {
    const now = new Date();
    timeDisplay.textContent = now.toLocaleTimeString();
}, 1000);

// Capture Photo
captureBtn.addEventListener('click', () => {
    const context = canvas.getContext('2d');
    
    // Set canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Add Overlay to Canvas
    const timestamp = new Date().toLocaleString();
    const locationText = `Lat: ${currentCoords.lat}, Lon: ${currentCoords.lon}`;
    
    // Gradient overlay for text readability
    const gradient = context.createLinearGradient(0, canvas.height - 100, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.7)');
    context.fillStyle = gradient;
    context.fillRect(0, canvas.height - 100, canvas.width, 100);
    
    context.fillStyle = "white";
    context.font = `${Math.floor(canvas.width / 30)}px Inter, sans-serif`;
    context.textAlign = "left";
    context.fillText(locationText, 20, canvas.height - 40);
    
    context.textAlign = "right";
    context.fillText(timestamp, canvas.width - 20, canvas.height - 40);
    
    // Show preview
    photoPreview.src = canvas.toDataURL('image/jpeg');
    resultContainer.classList.remove('hidden');
    resultContainer.scrollIntoView({ behavior: 'smooth' });
});

// Download Logic
downloadBtn.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `GeoCam_${Date.now()}.jpg`;
    link.href = canvas.toDataURL('image/jpeg');
    link.click();
});

// Webhook Logic
sendWebhookBtn.addEventListener('click', async () => {
    const url = webhookUrlInput.value.trim();
    if (!url) {
        alert("Please enter a Webhook URL in Settings.");
        settingsPanel.classList.remove('hidden');
        return;
    }

    sendWebhookBtn.disabled = true;
    sendWebhookBtn.textContent = "Sending...";
    sendWebhookBtn.classList.add('loading');

    try {
        const imageData = canvas.toDataURL('image/jpeg');
        const payload = {
            image: imageData,
            location: {
                lat: currentCoords.lat,
                lon: currentCoords.lon
            },
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            alert("Sent successfully! ✅");
        } else {
            throw new Error(`Server responded with ${response.status}`);
        }
    } catch (err) {
        console.error("Webhook error:", err);
        alert(`Failed to send: ${err.message}`);
    } finally {
        sendWebhookBtn.disabled = false;
        sendWebhookBtn.textContent = "Send to Webhook";
        sendWebhookBtn.classList.remove('loading');
    }
});

// Retake Logic
retakeBtn.addEventListener('click', () => {
    resultContainer.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Start
initCamera();
initLocation();
