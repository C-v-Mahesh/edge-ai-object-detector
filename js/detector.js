function loadScript(url, name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not download " + name + "."));
    };
    document.head.append(script);
  });
}

async function prepareDetectionLibraries() {
  if (!window.tf) {
    await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.21.0/dist/tf.min.js", "TensorFlow.js");
  }
  if (!window.cocoSsd) {
    await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js", "COCO-SSD");
  }
}

function drawBoxes(canvas, predictions) {
  const context = canvas.getContext("2d");
  context.lineWidth = Math.max(3, canvas.width / 200);
  context.strokeStyle = "#a9deff";
  const fontSize = Math.max(16, Math.round(canvas.width / 32));
  context.font = "bold " + fontSize + "px sans-serif";
  context.textBaseline = "top";
  for (const prediction of predictions) {
    const [x, y, width, height] = prediction.bbox;
    context.strokeRect(x, y, width, height);
    const labelWidth = context.measureText(prediction.class).width + 8;
    const left = Math.max(0, Math.min(x, canvas.width - labelWidth));
    const top = Math.max(0, y - fontSize - 4);
    context.fillStyle = "#162846";
    context.fillRect(left, top, labelWidth, fontSize + 4);
    context.fillStyle = "white";
    context.fillText(prediction.class, left + 4, top + 2);
  }
}
