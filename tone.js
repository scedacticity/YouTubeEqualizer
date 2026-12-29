const curves = new Map([
  ["linear", ["Linear", "y = x"]],
  ["gamma", ["Gamma", "y = x^(1/γ)"]],
  ["square", ["Gamma²", "y = x^(1/γ²)"]],
  ["log", ["Logarithmic", "y = ln(1 + kx) / ln(1 + k)"]],
  ["hybrid", ["Log + gamma", "y = [ln(1 + kx) / ln(1 + k)]^(1/γ)"]],
  ["asinh", ["Asinh", "y = asinh(kx) / asinh(k)"]],
  [
    "sigmoid",
    [
      "Sigmoid",
      "y = [S(x) − S(0)] / [S(1) − S(0)]\nS(x) = 1 / (1 + exp(−k(x − m)))",
    ],
  ],
]);
function curve(p) {
  const g = p.gamma / 100,
    k = p.strength / 10,
    m = p.mid / 100;
  const S = (x) => 1 / (1 + Math.exp(-k * (x - m)));
  const L = (x) => Math.log1p(k * x) / Math.log1p(k);
  switch (p.mode) {
    case "linear":
      return (x) => x;
    case "gamma":
      return (x) => x ** (1 / g);
    case "square":
      return (x) => x ** (1 / (g * g));
    case "log":
      return L;
    case "hybrid":
      return (x) => L(x) ** (1 / g);
    case "asinh":
      return (x) => Math.asinh(k * x) / Math.asinh(k);
    case "sigmoid":
      return (x) => (S(x) - S(0)) / (S(1) - S(0));
  }
}
const controls = [
  ["gamma", "Gamma", 10, 300, 100],
  ["brightness", "Brightness", 0, 200, 100],
  ["contrast", "Contrast", 0, 300, 100],
  ["black", "Black point", 0, 127, 0],
  ["white", "White point", 128, 255, 255],
  ["sharp", "Sharpness", 0, 100, 0],
  ["sat", "Saturation", 0, 300, 100],
  ["temp", "Warmth", -100, 100, 0],
  ["hue", "Hue", -180, 180, 0],
  ["red", "Red", 0, 200, 100],
  ["green", "Green", 0, 200, 100],
  ["blue", "Blue", 0, 200, 100],
];
function clean(input = {}) {
  const obj = {
    mode: curves.has(input.mode) ? input.mode : "gamma",
    strength: Number.isFinite(input.strength)
      ? Math.min(400, Math.max(1, input.strength))
      : 100,
    mid: Number.isFinite(input.mid) ? Math.min(95, Math.max(5, input.mid)) : 50,
    gray: !!input.gray,
    negative: !!input.negative,
  };
  for (const [id, , lo, hi, d] of controls)
    obj[id] = Number.isFinite(input[id])
      ? Math.max(lo, Math.min(hi, Math.round(input[id])))
      : d;
  return obj;
}
function picture(p, off) {
  if (off) return { svg: "", css: "" };
  let svg = "",
    css = [];
  const transfer = (fn) =>
    "<feComponentTransfer>" +
    ["R", "G", "B"].map((c, i) => "<feFunc" + c + " " + fn(i) + "/>").join("") +
    "</feComponentTransfer>";
  const linear = (gain, offset) =>
    'type="linear" slope="' + gain + '" intercept="' + offset + '"';
  if (p.white !== 255 || p.black)
    svg += transfer(() =>
      linear(255 / (p.white - p.black), -p.black / (p.white - p.black)),
    );
  if (["gamma", "square"].includes(p.mode)) {
    const exponent = (100 / p.gamma) ** (p.mode === "square" ? 2 : 1);
    if (exponent !== 1)
      svg += transfer(
        () =>
          'type="gamma" amplitude="1" exponent="' + exponent + '" offset="0"',
      );
  } else if (p.mode !== "linear") {
    const f = curve(p);
    const values = Array.from({ length: 1025 }, (_, i) =>
      f(i / 1024).toFixed(7),
    ).join(" ");
    svg += transfer(() => 'type="table" tableValues="' + values + '"');
  }
  const gains = [
    p.red * (1 + p.temp * 0.002),
    p.green,
    p.blue * (1 - p.temp * 0.002),
  ];
  if (gains.some((x) => x !== 100))
    svg += transfer((i) => linear(gains[i] / 100, 0));
  if (p.sharp) {
    const a = p.sharp / 200;
    svg +=
      '<feConvolveMatrix order="3" divisor="1" preserveAlpha="true" edgeMode="duplicate" kernelMatrix="0 ' +
      -a +
      " 0 " +
      -a +
      " " +
      (1 + 4 * a) +
      " " +
      -a +
      " 0 " +
      -a +
      ' 0"/>';
  }
  if (svg) css.push('url("#yve-tone-v1")');
  if (p.brightness !== 100) css.push("brightness(" + p.brightness + "%)");
  if (p.contrast !== 100) css.push("contrast(" + p.contrast + "%)");
  if (p.hue) css.push("hue-rotate(" + p.hue + "deg)");
  if (p.gray || p.sat !== 100)
    css.push("saturate(" + (p.gray ? 0 : p.sat) + "%)");
  if (p.negative) css.push("invert(1)");
  return { svg, css: css.join(" ") };
}
function summary(h) {
  let n = 0,
    sum = 0,
    sq = 0;
  h.forEach((c, i) => {
    n += c;
    sum += i * c;
    sq += i * i * c;
  });
  const mean = sum / n;
  function rank(r) {
    let t = 0;
    return h.findIndex((c) => (t += c) > r);
  }
  const med = (rank(Math.floor((n - 1) / 2)) + rank(Math.floor(n / 2))) / 2;
  const pct = (i) => ((100 * h[i]) / n).toFixed(1) + "%";
  return (
    "μ " +
    mean.toFixed(1) +
    "   σ " +
    Math.sqrt(Math.max(0, sq / n - mean * mean)).toFixed(1) +
    "\nMedian " +
    med +
    "   " +
    rank(0) +
    "–" +
    rank(n - 1) +
    "\n0: " +
    pct(0) +
    "   255: " +
    pct(255)
  );
}
function mathDetails(p) {
  const g = p.gamma / 100,
    k = p.strength / 10,
    m = p.mid / 100;
  const f = curve(p),
    a = p.mode === "square" ? 1 / (g * g) : 1 / g;
  const S = (x) => 1 / (1 + Math.exp(-k * (x - m)));
  const L = (x) => Math.log1p(k * x) / Math.log1p(k);
  const [explanation, deriv, slope] = {
    linear: [
      "Identity after the level adjustment. Equal input steps give equal output steps.",
      "1",
      (x) => 1,
    ],
    gamma: [
      "Taking logarithms gives ln y = a ln x, with a = 1/γ. Increasing γ above 1 lifts shadows. For a < 1 the slope diverges at black, although y(0) = 0.",
      "a x^(a−1)",
      (x) => a * x ** (a - 1),
    ],
    square: [
      "Two consecutive gamma passes give (x^(1/γ))^(1/γ) = x^(1/γ²). Thus a = 1/γ². This is still a power law, with stronger adjustment around γ = 1.",
      "a x^(a−1)",
      (x) => a * x ** (a - 1),
    ],
    log: [
      "Integrate 1/(1 + kt) from 0 to x and divide by the integral from 0 to 1. This fixes both endpoints. As k → 0 the ratio approaches x. The shadow slope is k / ln(1 + k).",
      "k / [(1 + kx) ln(1 + k)]",
      (x) => k / ((1 + k * x) * Math.log1p(k)),
    ],
    hybrid: [
      "First set L = ln(1 + kx) / ln(1 + k), then y = L^a with a = 1/γ. The chain rule multiplies the two local gains. At γ = 1 this is logarithmic. As k → 0 it approaches gamma.",
      "a L^(a−1) k / [(1 + kx) ln(1 + k)]",
      (x) => (a * L(x) ** (a - 1) * k) / ((1 + k * x) * Math.log1p(k)),
    ],
    asinh: [
      "asinh z = ln(z + √(1 + z²)). For kx ≪ 1, y ≈ kx / asinh k. For kx ≫ 1, y ≈ ln(2kx) / asinh k. The transition near x ≈ 1/k gives a finite slope at black while compressing bright structure.",
      "k / [√(1 + k²x²) asinh k]",
      (x) => k / (Math.hypot(1, k * x) * Math.asinh(k)),
    ],
    sigmoid: [
      "Subtract S(0), then divide by Δ = S(1) − S(0) to anchor black and white. The maximum slope k/(4Δ) occurs at the inflection x = m. After normalization y(m) need not equal ½ unless m = ½. As k → 0 the stretch approaches identity.",
      "k S(x) [1 − S(x)] / Δ",
      (x) => (k * S(x) * (1 - S(x))) / (S(1) - S(0)),
    ],
  }[p.mode];
  return [
    "1   Input domain",
    "For each encoded sRGB component c ∈ [0,1], x = clamp((255c − B)/(W − B), 0, 1). Here B = " +
      p.black +
      " and W = " +
      p.white +
      ". The graph begins after this clipping. These are display values, not calibrated linear photon counts.",
    "2   " + curves.get(p.mode)[0],
    curves.get(p.mode)[1],
    explanation,
    "3   Local contrast",
    "dy/dx = " + deriv,
    "For small changes, δy ≈ (dy/dx) δx. Signal variations and noise are amplified together. Values above 1 expand local contrast.",
    "x          y         dy/dx\n" +
      [0.01, 0.1, 0.5, 0.9]
        .map((x) =>
          [x.toFixed(2), f(x).toFixed(4), slope(x).toFixed(4)]
            .map((n) => n.padStart(7))
            .join("  "),
        )
        .join("\n"),
    "4   Rendering",
    "Linear and power curves use identity or an SVG exponent. Other curves use 1,025 uniformly spaced samples with linear interpolation. RGB gain, sharpening and color controls follow the plotted stretch. Applying a nonlinear stretch per channel can change hue.",
    "5   Source statistics",
    "Twice per second a 160 × 90 source frame is sampled before EQ. Y′ ≈ (54R′ + 183G′ + 19B′)/256, rounded to an 8-bit code. μ = ΣY′/N and σ = √(ΣY′²/N − μ²). The two percentages count samples at codes 0 and 255. These include black borders and cannot establish sensor clipping.",
  ];
}

// The observational examples are illustrative. Sources describe the underlying
// display transforms, not a calibration of the video or of these settings.
const stretchNotes = {
  linear: ["Use a galaxy core as a reference. Equal steps in the selected input interval stay equally spaced. Faint arms may barely register.", "Set black and white first. Use Linear as the baseline for other stretches.", "LinearStretch"],
  gamma: ["A power stretch can lift a faint nebula above a dark background. It also lifts sky noise.", "Try γ = 2 for a square-root stretch. Astropy’s exponent is 1/γ.", "PowerStretch"],
  square: ["This YtEq shortcut applies the power law twice. A faint halo brightens rapidly for γ > 1, but noise can dominate.", "Try γ = 1.41 for nearly the same result as ordinary γ = 2. Astropy’s exponent is 1/γ².", "PowerStretch"],
  log: ["A bright nucleus can overwhelm faint spiral arms. Log compresses the bright end to give dim structure more display range.", "Start at k = 10. Reduce k if the sky background looks too bright.", "LogStretch"],
  hybrid: ["This YtEq combination lets you compress a bright core with Log, then adjust midtones with Gamma.", "Start at γ = 1. Set k for the core, then lower γ slightly if the sky looks washed out.", "LogStretch", "PowerStretch"],
  asinh: ["Asinh is nearly linear near black and logarithmic higher up. It can show faint spiral arms and a bright nucleus together.", "Try k = 10. The transition is near x = 0.1. Unlike Lupton RGB, YtEq stretches channels independently, so hues can shift.", "AsinhStretch"],
  sigmoid: ["For a lunar scene, put the steepest part of the curve near the gray level of a crater floor. This trades contrast at the extremes for contrast near that level.", "Start at m = 0.5 and k = 10. This is a YtEq display option. The linked overview explains the general stretch principle.", "overview"],
};
