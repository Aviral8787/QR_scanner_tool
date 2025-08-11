const recordBtn = document.getElementById('recordBtn');
const preview = document.getElementById('preview');
let mediaRecorder, chunks = [];
let currentStream = null;
let isRecording = false;

// Helper: Stop all tracks in a stream
function stopStreamTracks(stream) {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
}

// Start stream from camera
async function startCamera() {
  if (currentStream) stopStreamTracks(currentStream);
  
  // iOS-specific constraints
  const constraints = {
    video: {
      facingMode: { ideal: "environment" },  // Changed from exact to ideal for better iOS compatibility
      width: { ideal: 1280 },
      height: { ideal: 720 }
    },
    audio: true
  };
  
  try {
    currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    preview.srcObject = currentStream;
    
    // iOS requires explicit play() call after user interaction
    preview.setAttribute('playsinline', ''); // Prevent fullscreen on iOS
    preview.setAttribute('autoplay', '');
    preview.setAttribute('muted', '');
    await preview.play();
  } catch (err) {
    console.log('Rear camera error:', err);
    // If rear camera fails, fall back to any available camera
    const fallbackConstraints = {
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: true
    };
    try {
      currentStream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
      preview.srcObject = currentStream;
      await preview.play();
    } catch (fallbackErr) {
      console.error('Camera fallback error:', fallbackErr);
      throw fallbackErr;
    }
  }
}

// Record button handler
recordBtn.onclick = async () => {
  try {
    if (!isRecording) {
      // Start recording
      if (!currentStream) {
        const constraints = {
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: true
        };
        try {
          currentStream = await navigator.mediaDevices.getUserMedia(constraints);
          preview.srcObject = currentStream;
          await preview.play();
        } catch (err) {
          console.log('Record camera error:', err);
          // If rear camera fails, fall back to any available camera
          const fallbackConstraints = {
            video: {
              facingMode: "user",
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: true
          };
          currentStream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
          preview.srcObject = currentStream;
          await preview.play();
        }
      }
      
      chunks = [];
      // Determine the best MIME type for the current device
      let mimeType = 'video/webm';
      if (MediaRecorder.isTypeSupported('video/mp4')) {
        mimeType = 'video/mp4';
      } else if (MediaRecorder.isTypeSupported('video/webm')) {
        mimeType = 'video/webm';
      } else if (MediaRecorder.isTypeSupported('video/quicktime')) {
        mimeType = 'video/quicktime';
      }

      mediaRecorder = new MediaRecorder(currentStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2500000 // 2.5 Mbps for better quality
      });
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { 
          type: mimeType 
        });
        
        // Add error handling for blob size
        if (blob.size === 0) {
          alert("Recording failed: Empty video file");
          return;
        }

        const formData = new FormData();
        formData.append('video', blob, `recording_${Date.now()}.${mimeType.split('/')[1]}`);
        const sessionId = new URLSearchParams(window.location.search).get('session') || 'anonymous';
        formData.append('sessionId', sessionId);

        try {
          const response = await fetch('/upload', {
            method: 'POST',
            body: formData
          });
          
          if (response.ok) {
            alert("Recording uploaded successfully!");
          } else {
            const errorText = await response.text();
            throw new Error(`Upload failed: ${errorText}`);
          }
        } catch (uploadError) {
          console.error('Upload error:', uploadError);
          alert("Failed to upload recording. Please try again. Error: " + uploadError.message);
        }
      };

      mediaRecorder.start();
      recordBtn.textContent = '⏹ Stop Recording';
      isRecording = true;
    } else {
      // Stop recording
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
      recordBtn.textContent = '🎥 Start Recording';
      isRecording = false;
    }
  } catch (err) {
    console.error('Recording error:', err);
    alert('Error accessing camera or microphone: ' + err.message);
  }
};

// On load, initialize camera and alert if permission fails
window.addEventListener('DOMContentLoaded', async () => {
  try {
    // Set up video element for iOS
    preview.setAttribute('playsinline', '');
    preview.setAttribute('autoplay', '');
    preview.setAttribute('muted', '');
    
    // Request camera and microphone permissions with iOS-compatible constraints
    const constraints = {
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: true
    };
    
    try {
      await startCamera();
    } catch (err) {
      console.error('Initial camera setup error:', err);
      alert('Camera or microphone permission denied or not available: ' + err.message);
    }
  } catch (err) {
    console.error('DOM load error:', err);
    alert('Camera or microphone permission denied or not available: ' + err.message);
  }
});
