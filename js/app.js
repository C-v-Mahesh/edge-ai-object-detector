const video = document.getElementById("camera");
const cameraStatus = document.getElementById("camera-status");
const cameraButton = document.getElementById("camera-button");
const modelButton = document.getElementById("model-button");
const modelChoice = document.getElementById("model-choice");
const modelStatus = document.getElementById("model-status");
const detectButton = document.getElementById("detect-button");
const resultStatus = document.getElementById("result-status");
const resultImage = document.getElementById("result-image");
const liveButton = document.getElementById("live-button");
const liveBoxes = document.getElementById("live-boxes");
const liveStatus = document.getElementById("live-status");
const liveFps = document.getElementById("live-fps");
const liveLatency = document.getElementById("live-latency");
const benchmarkButton = document.getElementById("benchmark-button");
const benchmarkStatus = document.getElementById("benchmark-status");
let model;
let benchmarking = false;
let loadingModel = false;
let detecting = false;
let live = false;
let liveLoopPending = false;

function updateControls() {
  modelChoice.disabled = loadingModel || detecting || liveLoopPending || benchmarking;
  modelButton.disabled = Boolean(model) || loadingModel || benchmarking;
  benchmarkButton.disabled = video.hidden || detecting || liveLoopPending || loadingModel || benchmarking;
  const unavailable = !model || video.hidden || detecting || benchmarking;
  detectButton.disabled = unavailable || liveLoopPending;
  liveButton.disabled = unavailable || (liveLoopPending && !live);
  if (!detectButton.disabled && resultImage.hidden) {
    resultStatus.textContent = "Aim the camera at an object and click Detect once.";
  }
}

function stopLive() {
  live = false;
  liveBoxes.hidden = true;
  liveButton.textContent = "Start live detection";
  liveStatus.textContent = "";
  liveFps.textContent = "—";
  liveLatency.textContent = "—";
  updateControls();
}

liveButton.addEventListener("click", async () => {
  if (live) {
    stopLive();
    return;
  }
  if (!model || video.hidden || detecting || liveLoopPending) return;
  live = true;
  liveLoopPending = true;
  liveButton.textContent = "Stop live detection";
  liveStatus.textContent = "Looking for objects…";
  updateControls();
  let windowStart = performance.now();
  let checks = 0;
  let totalDetectionMs = 0;
  try {
    while (live) {
      const width = video.videoWidth;
      const height = video.videoHeight;
      const detectionStart = performance.now();
      const predictions = await model.detect(video);
      const detectionMs = performance.now() - detectionStart;
      if (!live) break;
      if (liveBoxes.width !== width) liveBoxes.width = width;
      if (liveBoxes.height !== height) liveBoxes.height = height;
      liveBoxes.getContext("2d").clearRect(0, 0, width, height);
      drawBoxes(liveBoxes, predictions);
      liveBoxes.hidden = false;
      const labels = predictions.map(item => item.class).join(", ");
      const message = labels ? "Detected: " + labels : "Looking for objects…";
      if (liveStatus.textContent !== message) liveStatus.textContent = message;
      checks++;
      totalDetectionMs += detectionMs;
      const now = performance.now();
      const elapsedMs = now - windowStart;
      if (elapsedMs >= 1000) {
        liveFps.textContent = (checks * 1000 / elapsedMs).toFixed(1);
        liveLatency.textContent = (totalDetectionMs / checks).toFixed(1);
        windowStart = now;
        checks = 0;
        totalDetectionMs = 0;
      }
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  } catch (error) {
    if (live) {
      stopLive();
      liveStatus.textContent = "Live detection failed. " + error.message;
    }
  } finally {
    liveLoopPending = false;
    updateControls();
  }
});

detectButton.addEventListener("click", async () => {
  const stream = video.srcObject;
  if (!model || !stream || detecting || liveLoopPending) return;
  detecting = true;
  updateControls();
  resultStatus.textContent = "Checking one picture…";
  try {
    resultImage.width = video.videoWidth;
    resultImage.height = video.videoHeight;
    const context = resultImage.getContext("2d");
    context.drawImage(video, 0, 0);
    resultImage.hidden = false;
    const predictions = await model.detect(resultImage);
    if (video.srcObject !== stream) return;
    drawBoxes(resultImage, predictions);
    resultStatus.textContent = predictions.length
      ? "Detected: " + predictions.map(item => item.class).join(", ")
      : "No objects detected. Try a closer, well-lit view and click Detect once again.";
  } catch (error) {
    if (video.srcObject === stream) resultStatus.textContent = "Detection failed. " + error.message;
  } finally {
    detecting = false;
    updateControls();
  }
});

function resetSelectedModel() {
  if (model) model.dispose();
  model = undefined;
  resultImage.hidden = true;
  resultStatus.textContent = "Load the selected model to test a picture.";
  modelStatus.textContent = modelChoice.selectedOptions[0].text + " is ready to download.";
  modelButton.textContent = "Load model";
  modelButton.disabled = false;
  updateControls();
}
modelChoice.addEventListener("change", resetSelectedModel);

async function loadSelectedModel() {
  const modelName = modelChoice.selectedOptions[0].text;
  loadingModel = true;
  updateControls();
  modelButton.disabled = true;
  modelStatus.textContent = "Loading TensorFlow.js and COCO-SSD…";
  try {
    await prepareDetectionLibraries();
    modelStatus.textContent = "Preparing " + modelName + "…";
    await window.tf.ready();
    model = await window.cocoSsd.load({ base: modelChoice.value });
    modelStatus.textContent = modelName + " is ready.";
    modelButton.textContent = "Model loaded";
  } catch (error) {
    modelStatus.textContent = "Model loading failed. " + error.message;
    modelButton.textContent = "Retry model download";
    return false;
  } finally {
    loadingModel = false;
    updateControls();
  }
  return true;
}
modelButton.addEventListener("click", loadSelectedModel);

benchmarkButton.addEventListener("click", async () => {
  if (benchmarkButton.disabled) return;
  benchmarking = true;
  updateControls();
  const picture = document.createElement("canvas");
  const options = Array.from(modelChoice.options);
  try {
    for (const option of options) {
      document.getElementById(option.value + "-rate").textContent = "—";
      document.getElementById(option.value + "-time").textContent = "—";
    }
    picture.width = video.videoWidth;
    picture.height = video.videoHeight;
    picture.getContext("2d").drawImage(video, 0, 0);
    for (const option of options) {
      benchmarkStatus.textContent = "Preparing " + option.text + "…";
      if (modelChoice.value !== option.value) {
        modelChoice.value = option.value;
        resetSelectedModel();
      }
      if (!model && !(await loadSelectedModel())) {
        throw new Error(modelStatus.textContent);
      }
      const result = await measureModel(model, picture, () => {
        benchmarkStatus.textContent = "Timing " + option.text + "?";
      });
      document.getElementById(option.value + "-rate").textContent = result.checksPerSecond.toFixed(1);
      document.getElementById(option.value + "-time").textContent = result.averageMs.toFixed(1);
    }
    benchmarkStatus.textContent = "Complete. Tested one " + picture.width + " × " + picture.height + " picture.";
  } catch (error) {
    benchmarkStatus.textContent = "Benchmark stopped. " + error.message;
  } finally {
    picture.width = 0;
    benchmarking = false;
    updateControls();
  }
});

function stopCamera(message = "Camera is off") {
  stopLive();
  if (video.srcObject) {
    for (const track of video.srcObject.getTracks()) track.stop();
    video.srcObject = null;
  }
  video.hidden = true;
  cameraStatus.hidden = false;
  cameraStatus.textContent = message;
  cameraButton.textContent = "Start camera";
  resultImage.hidden = true;
  resultImage.width = 0;
  resultStatus.textContent = "Start the camera and load the model to test a picture.";
  updateControls();
}

cameraButton.addEventListener("click", async () => {
  if (video.srcObject) {
    stopCamera();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatus.textContent = "Camera access is unavailable here. Open the file in Edge or Chrome on your laptop, or use HTTPS on your phone.";
    return;
  }
  cameraButton.disabled = true;
  cameraStatus.textContent = "Waiting for camera access…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    video.srcObject = stream;
    stream.getVideoTracks()[0].addEventListener("ended", () => {
      if (video.srcObject === stream) stopCamera("Camera disconnected. Try starting it again.");
    }, { once: true });
    await video.play();
    video.hidden = false;
    cameraStatus.hidden = true;
    cameraButton.textContent = "Stop camera";
    updateControls();
  } catch (error) {
    const messages = {
      NotAllowedError: "Camera access was blocked. Check the camera permission in your browser and Windows settings.",
      NotFoundError: "No camera found. Connect a webcam or try the project on your phone later.",
      NotReadableError: "The camera could not start. Close any apps using it and try again."
    };
    stopCamera(messages[error.name] || error.name + ": " + error.message);
  } finally {
    cameraButton.disabled = false;
  }
});
window.addEventListener("pagehide", () => stopCamera());
