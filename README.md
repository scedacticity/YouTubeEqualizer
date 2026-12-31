# YouTube Accessibility Suite

*Accessibility should never come at the expense of privacy.*

Two independent extensions for desktop YouTube in Brave, each designed around a different need.

| Tool | What it does | Availability |
| --- | --- | --- |
| **YtVEq** · YouTube Video Equalizer | Adjust brightness, contrast and color to make details easier to see. | [Install video controls](#install) · Active development |
| **YtAEq** · YouTube Audio Equalizer | Adjust five frequency bands or try the Speech preset to bring voices forward. | Local prototype · No public download yet |

**Committed to privacy and the open-source ethos.** Our extensions process media locally. We build them without advertising, tracking, telemetry, subscriptions or paywalls. The video source is available here for inspection and improvement.

[![Support scedacity on Ko-fi](tip.svg)](https://scedacticity.github.io/ThermalDesk-Demo/scedacity/support.html#tip)

Contributions are optional. [All projects](https://scedacticity.github.io/ThermalDesk-Demo/scedacity/) · [Get help](https://scedacticity.github.io/ThermalDesk-Demo/scedacity/support.html) · [Privacy](https://scedacticity.github.io/ThermalDesk-Demo/scedacity/privacy.html) · [Terms](https://scedacticity.github.io/ThermalDesk-Demo/scedacity/terms.html)

## YtVEq · Video controls

The current public download (v1.1.3) still displays the original name **YtEq**. YtVEq is the new name for the same project.

A local picture adjustment panel for desktop YouTube in Brave. Explore seven transfer functions inspired by astronomical imaging, compare the result with the original and save your favorite settings. YouTube layout changes, browser updates and GPU differences may affect results.

<img src="docs/panel.webp" width="334" alt="YtEq 1.1.3 control panel showing the Asinh curve at k = 10. Input 0.500 maps to output 0.771.">

## Why offer more than brightness?

YtVEq includes unusual gamma settings for **people with low vision or reduced contrast sensitivity**. A face in shadow and a sunlit window can share a frame. Raising brightness can push the window to white before the face becomes easy to see. A stretch lets the viewer redistribute contrast across the available display range.

Try **Gamma** at 1.4. If the face is still hard to distinguish, compare **Gamma²** at the same setting. A shadow value of 0.10 maps to about 0.19 with Gamma and 0.31 with Gamma². Both keep white at 1.0. For finer control, ordinary Gamma at 1.96 gives the same result as Gamma² at 1.4. If the picture looks washed out, reduce gamma or try **Asinh**. Press **B** to compare and save whichever setting is comfortable.

Preferences vary. Fullerton and Peli [studied viewer preferences for enhanced television video](https://doi.org/10.1889/1.2896328) in people with visual impairments. Their study examined a different enhancement system. YtVEq's curves are adjustable viewing aids with no clinical validation.

## Install

1. Download the [main branch ZIP](https://github.com/scedacticity/YouTubeEqualizer/archive/refs/heads/main.zip) and extract it to a permanent folder.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the extracted directory containing `manifest.json`.
4. Reload YouTube, open a video and press **E** or click **☼ YtEq**.

To update, replace the source files in that same directory, reload the extension in Brave and refresh YouTube. No build step or external service is required.

## Try it

Select **Asinh** under **Stretch**. Increase *k* to lift dim structure while compressing brighter values. Sweep across the plot to read normalized input and output. Hover for the equation or expand **Math details** for the derivative and a table of local contrast gains. Press **B** for a comparison with the unadjusted frame.

| Control | Action |
| --- | --- |
| E | Show or hide the panel |
| B | Bypass or restore the picture adjustments |
| Double-click a picture slider | Restore its default |
| Drag a panel header | Move the panel |
| Save as | Store a named preset locally |
| Stats | Toggle a floating source statistics window that can stay open when EQ closes |
| Histogram | Show sampled source luma on a square-root count scale |

## Why this stretch?

Choose **Stretch → Asinh** and open **Why this stretch?** directly below the selector. Leave the note open and switch curves. Each note pairs an observing example with a starting adjustment and direct references. **Math details** gives the derivative, local gain table and processing order.

### Astronomical basis

In an image of a galaxy, a linear display that preserves structure in the bright nucleus can leave the outer arms barely visible. An intensity transfer function redistributes display contrast. For a small signal change, the local gain is the slope of the curve. The same gain acts on local noise. A stretch cannot manufacture signal-to-noise ratio.

[Astropy](https://www.astropy.org/) is an open-source Python library for astronomy. Its [image visualization tools](https://docs.astropy.org/en/stable/visualization/normalization.html) separate two choices. The **display interval** sets which pixel values appear black and white. The **stretch** determines how the shades in between are distributed. For example, a logarithmic stretch gives faint spiral arms more contrast by compressing differences in the bright nucleus.

YtVEq implements these ideas in JavaScript, so you don’t need Python or Astropy. The black and white points set the interval, and the selected curve stretches each encoded sRGB channel independently. Video frames have already been rendered and may also have been compressed.

| Astronomical display goal | YtVEq mapping and reference |
| --- | --- |
| Establish a baseline | [Linear](https://docs.astropy.org/en/stable/api/astropy.visualization.LinearStretch.html) preserves equal increments within the interval. |
| Lift faint nebulosity | [Power](https://docs.astropy.org/en/stable/api/astropy.visualization.PowerStretch.html) with exponent 1/γ. Gamma² is a YtVEq shortcut for exponent 1/γ². |
| Compress a bright core | [Log](https://docs.astropy.org/en/stable/api/astropy.visualization.LogStretch.html) uses Astropy parameter a = k. Log + gamma is a YtVEq composition. |
| Retain a nearly linear response at low intensity | [Asinh](https://docs.astropy.org/en/stable/api/astropy.visualization.AsinhStretch.html) uses a = 1/k. For k = 10 the transition is near x = 0.1. |
| Emphasize a narrow range of lunar tones | YtVEq’s normalized logistic curve has maximum slope at m. This is an illustrative application of the general [interval and stretch framework](https://docs.astropy.org/en/stable/visualization/normalization.html). |

**Color matters.** Robert Lupton et al., [“Preparing Red-Green-Blue Images from CCD Data,”](https://doi.org/10.1086/382245) *Publications of the Astronomical Society of the Pacific* 116 (2004), 133–137, describe a shared intensity mapping for astronomical color images. In simplified form, the common factor f(I)/I applied to all three channels preserves their ratios before clipping. YtVEq instead applies f to each channel separately. For instance, square-root stretching a red-to-green ratio of 4 gives a ratio of 2. See also [Astropy’s Lupton RGB implementation](https://docs.astropy.org/en/stable/api/astropy.visualization.make_lupton_rgb.html).

## Intensity transfer functions

Each normalized sRGB channel passes through the black and white point adjustment first. The plot shows the selected stretch after that step and before channel gain, sharpening and color controls. The dashed diagonal is the identity. Input and output are display code values. This extension does not calibrate images or recover data lost to clipping or compression.

| Stretch | Mapping |
| --- | --- |
| Linear | $y=x$ |
| Gamma | $y=x^{1/γ}$ |
| Gamma² | $y=x^{1/γ²}$ |
| Logarithmic | $L(x)=\ln(1+kx)/\ln(1+k)$ |
| Log + gamma | $y=L(x)^{1/γ}$ |
| Asinh | $y=\mathrm{asinh}(kx)/\mathrm{asinh}(k)$ |
| Sigmoid | $y=(S(x)-S(0))/(S(1)-S(0))$, where $S(x)=1/(1+\exp(-k(x-m)))$ |

## Measurements and limitations

Stats and Histogram sample a downscaled 160 × 90 source frame twice a second while visible. Mean, population standard deviation, median, range and endpoint percentages use 8-bit luma before EQ. Letterboxing affects the results. The dropped-frame counter comes from the video element. Browser protections may prevent frame sampling. Large frames and sharpening may increase rendering load.

If controls become unresponsive, close and reopen the panel with **E**. A page refresh may be needed. For feedback, please include the browser version, playback mode and steps to reproduce in [Issues](https://github.com/scedacticity/YouTubeEqualizer/issues).

## Privacy and testing

Runs on www.youtube.com. The extension saves adjustments, opacity, bypass state and presets in local browser storage. It does not upload frames, statistics or settings. This project is independent of YouTube and Brave.

Run `node test.cjs` to check the math. For browser testing, check normal videos, Shorts and fullscreen, toggle bypass, compare frame drops and confirm presets survive a reload.
