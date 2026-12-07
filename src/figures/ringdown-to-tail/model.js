// Port of pm_spirals/src/scripts/spiral_inference.py (real mode, one QNM and one tail).
// Rows for both the model and the sxs.ipynb export are [elapsed/M, |Z|, |Re Z|,
// phase frequency / QNM frequency, M² times phase acceleration].
export function modelSamples({rho, phase, exponent, origin}, omega, tau) {
  const reference = 35;
  const damping = -1 / tau;
  return Array.from({length: 3650}, (_, i) => {
    const elapsed = i / 10;
    const age = reference + elapsed - origin;
    const amplitude = rho * Math.exp(damping * elapsed);
    const angle = omega * elapsed - phase;
    let real = amplitude * Math.cos(angle);
    let imag = amplitude * Math.sin(angle);
    let tail = (age / (reference - origin)) ** -exponent;
    const derivatives = [];
    for (let order = 0; order <= 3; order++) {
      derivatives.push(real + tail);
      [real, imag] = [damping * real - omega * imag, omega * real + damping * imag];
      tail *= -(exponent + order) / age;
    }
    // Filter the real multipole and its first two derivatives using Eq. (2).
    const filtered = (n) => [derivatives[n] / 2,
      (damping * derivatives[n] - derivatives[n + 1]) / (2 * omega)];
    const [a, b] = filtered(0);
    const [c, d] = filtered(1);
    const [e, f] = filtered(2);
    const norm = a*a + b*b;
    const growth = (a*c + b*d) / norm;
    const frequency = (a*d - b*c) / norm;
    const acceleration = (a*f - b*e) / norm - 2 * growth * frequency;
    return [elapsed, Math.hypot(a, b), Math.abs(a), frequency / omega, acceleration];
  });
}
