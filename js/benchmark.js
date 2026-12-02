async function measureModel(model, picture, onTimingStart) {
  const warmupChecks = 3;
  const timedChecks = 30;
  for (let i = 0; i < warmupChecks; i++) {
    await model.detect(picture);
  }

  onTimingStart();
  await new Promise(resolve => requestAnimationFrame(resolve));
  const start = performance.now();
  for (let i = 0; i < timedChecks; i++) {
    await model.detect(picture);
  }
  const elapsedMs = performance.now() - start;
  return {
    averageMs: elapsedMs / timedChecks,
    checksPerSecond: timedChecks * 1000 / elapsedMs
  };
}
