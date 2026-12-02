# Edge AI Object Detector

Point a phone or laptop camera at a cup. This web app can label it and draw a rectangle around it as it moves. Its built-in benchmark lets you try the same picture with two object detection models and measure how much time each one needs on your device.

**[Open the live detector](https://c-v-mahesh.github.io/edge-ai-object-detector/)**

This is **edge AI** because the device holding the camera also makes the predictions. GitHub Pages delivers the website, and the browser downloads the software and model files. The app processes camera pictures in browser memory. Its camera request asks for video only.

## Try it with a cup

1. Open the live detector in Chrome on Android or in Edge or Chrome on a laptop. Use Wi-Fi if mobile data is limited, since the first model load downloads files.
2. Click **Start camera** and allow camera access when the browser asks. On a phone, the app requests the rear camera when available. Check that you can see the cup in the preview.
3. Under **Detection controls**, keep **Lite MobileNet v2** selected and click **Load model**. Wait for the ready message.
4. Click **Start live detection**. Move the cup slowly. When the model recognizes it, a box and the label **cup** appear. The readings below the preview update as the model checks pictures.
5. Click **Stop live detection** to pause the checks. With the camera still on, expand **Single picture test** and click **Detect once** to inspect a still picture with its labels. Click **Stop camera** when finished.

## How a picture becomes a labeled box

**TensorFlow.js** is the JavaScript library that runs the model in the browser. **COCO-SSD** is a pretrained object detector. *Pretrained* means its developers already taught it to recognize objects using labeled pictures. It supports 80 everyday object categories. Lite MobileNet v2 and MobileNet v2 are two versions available through the same detector. [COCO-SSD model documentation](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd)

1. **Capture.** The browser shows the camera stream in a video element. One picture from that stream is called a *frame*.
2. **Predict.** The app passes the current picture to `model.detect()`. Using a trained model to make a prediction is called *inference*. Each result includes a category name, a confidence score, and a box position.
3. **Draw.** A *bounding box* is a rectangle described by its left edge, top edge, width, and height. The app draws the box and category name on a transparent drawing surface, called a *canvas*, over the camera preview.
4. **Repeat.** The live loop waits for one check to finish, replaces the old boxes, and schedules the next check. If a cup leaves the picture and the next check finds nothing, the old box disappears.

## Reproduce the benchmark

A **benchmark** is a repeatable measurement. Start the camera, point it at an everyday object, pause live detection, and click **Compare both models**. Keep the tab visible until the status says **Complete**.

The app captures **one still picture** and uses it for both models. Lite runs first, followed by MobileNet v2. Each model gets **3 warm-up checks** to prepare the browser for repeated work. The timer then covers **30 consecutive checks**. Model downloads, warm-up, drawing boxes, and camera capture all happen outside the timed batch.

| Windows laptop · one measured run | Checks per second | Average milliseconds per check |
| --- | ---: | ---: |
| Lite MobileNet v2 | 137.0 | 7.3 |
| MobileNet v2 | 98.7 | 10.1 |

Lite used about **28% less time per check** in this run, calculated as `(10.1 − 7.3) ÷ 10.1`. These figures describe speed on the tested laptop. Accuracy would need a separate test against pictures with known labels and box positions. To compare another device, record its model, browser, the picture dimensions shown at completion, and both table rows. A screenshot of the table is sufficient to share timing results.

### How to read the numbers

| Reading | What the app measures |
| --- | --- |
| Live **Detection FPS** | Completed detection checks divided by elapsed seconds in the live loop. FPS means frames per second. The loop can check the same camera frame more than once. |
| Live **Average ms per detection** | Average time spent waiting for `model.detect()` during the reporting interval. One millisecond (ms) is one thousandth of a second. The live loop also spends time drawing and waiting for the browser to display the next update. |
| Benchmark **Checks/s** and **Average ms/check** | Two ways to express the same 30-check batch. Divide 30 by elapsed seconds for checks/s, or elapsed milliseconds by 30 for ms/check. |

## Run the project locally

On the repository page, choose **Code → Download ZIP**. In Windows, right-click the downloaded file, select **Extract All**, then open `index.html` from the extracted folder in Edge or Chrome. Keep the stylesheet and the `js` folder alongside it. An internet connection is needed for the initial library and model downloads. For a phone, use the live HTTPS link so the browser can request camera access over a secure connection.

### Where to find the code

| File | What to look for |
| --- | --- |
| [index.html](./index.html) | The page layout, camera preview, model menu, buttons, and benchmark table. |
| [styles.css](./styles.css) | The colors, typography, and layout rules that stack the controls below the camera on narrow screens. |
| [js/app.js](./js/app.js) | Camera permission, model selection, the live detection loop, timing displays, and the actions behind the buttons. |
| [js/detector.js](./js/detector.js) | Loading TensorFlow.js 3.21.0 and COCO-SSD 2.2.3, plus drawing the box and label for each prediction. |
| [js/benchmark.js](./js/benchmark.js) | The warm-up, timed checks, and two calculations used in the results table. |

## Troubleshooting

| What you see | What to try |
| --- | --- |
| Camera permission is blocked | Open the site's permissions in the browser, allow camera access, reload, and click **Start camera**. If access is still blocked, check that the operating system allows the browser to use the camera. |
| The preview stays black | Check the lens cover, close other apps using the camera, then stop and restart the camera. On Android, open the HTTPS demo directly in Chrome. |
| The picture moves but there are no boxes | Check that the model is ready and the button reads **Stop live detection**, which means the loop is running. Try one well-lit cup or bottle with the whole object visible. |
| Loading fails or a button is gray | For a failed download, check the connection and click **Retry model download**. For a disabled benchmark button, start the camera and stop live detection. |
| The detector feels slow | Try Lite MobileNet v2 and close other busy tabs. Run the benchmark on that device to see how much time each model actually takes. |

## Project scope

The engineering work in this repository is the camera integration, browser inference loop, visual overlay, timing, and controlled model comparison. Training was performed upstream by the model developers. The implementation runs in a web browser. Porting it to an FPGA (a chip with programmable logic) would be a separate hardware project requiring its own implementation and measurements.
