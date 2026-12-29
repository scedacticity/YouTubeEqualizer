# YtEq — YouTube Video Equalizer

**Active development · v1.1.2**  
A local picture adjustment panel for desktop YouTube in Brave. Explore seven transfer functions inspired by astronomical imaging, compare the result with the original and save your favorite settings. YouTube layout changes, browser updates and GPU differences may affect results.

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

## Transfer functions

Each normalized sRGB channel passes through the black and white point adjustment first. The plot shows the selected stretch after that step and before channel gain, sharpening and color controls. The dashed diagonal is the identity. Input and output are display code values. This extension does not calibrate images or recover data lost to clipping or compression.

| Stretch | Mapping |
| --- | --- |
| Linear | $y=x$ |
| Gamma | $y=x^{1/γ}$ |
| Gamma² | $y=x^{1/γ²}$ |
| Logarithmic | $L(x)=\ln(1+kx)/\ln(1+k)$ |
| Log + gamma | $y=L(x)^{1/γ}$ |
| Asinh | $y=\operatorname{asinh}(kx)/\operatorname{asinh}(k)$ |
| Sigmoid | $y=(S(x)-S(0))/(S(1)-S(0))$, where $S(x)=1/(1+\exp(-k(x-m)))$ |

## Measurements and limitations

Stats and Histogram sample a downscaled 160 × 90 source frame twice a second while visible. Mean, population standard deviation, median, range and endpoint percentages use 8-bit luma before EQ. Letterboxing affects the results. The dropped-frame counter comes from the video element. Browser protections may prevent frame sampling. Large frames and sharpening may increase rendering load.

If controls become unresponsive, close and reopen the panel with **E**. A page refresh may be needed. For feedback, please include the browser version, playback mode and steps to reproduce in [Issues](https://github.com/scedacticity/YouTubeEqualizer/issues).

## Privacy and testing

Runs on www.youtube.com. The extension saves adjustments, opacity, bypass state and presets in local browser storage. It does not upload frames, statistics or settings. This project is independent of YouTube and Brave.

Run `node test.cjs` to check the math. For browser testing, check normal videos, Shorts and fullscreen, toggle bypass, compare frame drops and confirm presets survive a reload.
