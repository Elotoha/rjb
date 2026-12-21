// Match the GPU budget to sustained frame times, not individual stalls.
// Automatic mode targets 60 Hz. Ultra's extra resolution is opt-in.
const steps = [0.56, 0.62, 0.69, 0.76, 0.82, 0.89, 0.95, 1];
const manual = [0.62, 0.82, 1, 1.22];
export function renderBudget() {
  let previous,
    elapsed = 0,
    frames = 0,
    stable = 0,
    index = steps.length - 1;
  const budget = {
    level: 2,
    scale: 1,
    sample(preset, playing, seconds) {
      if (preset !== previous) {
        elapsed = frames = stable = 0;
        previous = preset;
        if (preset >= 0) {
          budget.level = preset;
          budget.scale = manual[preset];
          return;
        }
        index = steps.length - 1;
      }
      if (preset >= 0) return;
      if (!playing || seconds <= 0 || seconds >= 0.5) {
        elapsed = frames = stable = 0;
      } else {
        frames++;
        elapsed += seconds;
        if (elapsed >= 1.25) {
          const fps = frames / elapsed;
          stable = fps >= 58 ? stable + 1 : 0;
          if (fps < 54) index = Math.max(0, index - (fps < 39 ? 2 : 1));
          else if (stable >= 3) {
            index = Math.min(steps.length - 1, index + 1);
            stable = 0;
          }
          elapsed = frames = 0;
        }
      }
      budget.level = index < 2 ? 0 : index < 5 ? 1 : 2;
      budget.scale = steps[index];
    },
  };
  return budget;
}

export function shadowSize(light, pixels) {
  const shadow = light.shadow;
  if (shadow.mapSize.x === pixels) return;
  shadow.mapSize.set(pixels, pixels);
  shadow.map?.setSize(pixels, pixels);
  shadow.needsUpdate = true;
}
