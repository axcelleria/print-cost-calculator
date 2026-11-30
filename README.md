# A4 Print Cost Calculator

A lightweight, dependency-free browser prototype for composing an A4 print page and estimating its color ink usage.

## Run locally

Open `index.html` in a modern browser. No package installation, build step, server, or external library is required.

## Current prototype features

- A4 portrait and landscape canvas
- Paste an image with Ctrl+V
- Upload one or multiple images
- Drag images to reposition them
- Resize the selected image using its bottom-right handle
- Rotate, fit, select, and delete images
- Analyze the complete composed page, not individual objects
- Live estimate after canvas changes, plus a manual Analyze button
- Export the final page as PNG

## Pricing rules

- Full-page baseline: IDR 3,000
- Minimum price: IDR 1,000
- Maximum price: IDR 3,000
- Rounding increment: IDR 500
- Formula: `clamp(1000, 3000, round(rawEstimate / 500) * 500)`
- Raw estimate: `3000 * estimatedPageInkCoverage`

## Important: estimation model

The prototype converts each rendered RGB pixel to an approximate CMYK representation and calculates a normalized combined channel-coverage index over the entire A4 page. White space contributes zero estimated coverage; overlapping images are analyzed only as they appear in the final composition.

This is a **relative heuristic**, not a physical measurement of Epson L3150 ink consumption. Actual ink use depends on printer driver settings, print quality, paper, color management, ink formulation, maintenance cycles, and the image. The IDR 3,000 baseline should be calibrated against representative real prints before treating estimates as actual ink costs.

## Deployment

This is a static site. Publish the repository root using GitHub Pages or any static Git host.