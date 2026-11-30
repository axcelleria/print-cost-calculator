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

The calculator supports two print types, using the same automatic coverage classification and tier ratios:

| Tier | Ratio | Standard color (base IDR 3,000) | Photo print (base IDR 10,000) |
|---|---:|---:|---:|
| Light | 50% | IDR 1,500 | IDR 5,000 |
| Medium | 75% | IDR 2,250 | IDR 7,500 |
| Heavy | 100% | IDR 3,000 | IDR 10,000 |

Choose **Standard color** or **Photo print** in the Print type selector. The tier selector can override automatic classification; the same selected ratio is applied to either print type.

Automatic classification measures the complete rendered page:
- **Occupied area**: proportion of page pixels that are not near-white.
- **Ink density**: average estimated CMYK channel load within the occupied area.
- A page with at least 55% occupied area is classified as at least medium, even when its image is pale.
- Heavy pricing requires broad coverage and sufficiently high ink density.

The price selector can override automatic classification and manually choose any of the three tiers.

## Important: estimation model

The prototype converts each rendered RGB pixel to an approximate CMYK representation. It measures near-white-excluded occupied page area and average estimated ink density within that area, then assigns a fixed pricing tier. White space contributes no occupied area; overlapping images are analyzed only as they appear in the final composition.

This is a **relative heuristic**, not a physical measurement of Epson L3150 ink consumption. Actual ink use depends on printer driver settings, print quality, paper, color management, ink formulation, maintenance cycles, and the image. The IDR 3,000 standard-color and IDR 10,000 photo-print baselines should be calibrated against representative real prints before treating estimates as actual ink costs.

## Deployment

This is a static site. Publish the repository root using GitHub Pages or any static Git host.