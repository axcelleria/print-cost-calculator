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

Automatic pricing is based on **occupied page area**, not ink density. A blank page costs IDR 0. Standard-color pricing:

| Occupied page area | Tier | Standard color | Photo paper* |
|---:|---|---:|---:|
| 0% | Blank | IDR 0 | IDR 0 |
| Below 30% | Small | IDR 1,000 | IDR 3,300 |
| 30–<50% | Medium | IDR 1,500 | IDR 5,000 |
| 50–<65% | Medium large | IDR 2,000 | IDR 6,700 |
| 65–<80% | Large | IDR 2,500 | IDR 8,300 |
| 80–100% | Full A4 | IDR 3,000 | IDR 10,000 |

*Photo-paper prices use the same proportions as standard color, scaled from the IDR 10,000 full-A4 price and rounded to the nearest IDR 100.*

The **Price selection** control can override automatic classification with any of the five coverage tiers. Blank pages remain IDR 0 even when an override is selected.

Grayscale images and text/document pricing are intentionally not prioritized for automatic classification; they can be priced manually.

## Important: estimation model

The calculator analyzes the complete rendered page. **Occupied page area** is the proportion of pixels that differ from near-white; overlapping images are counted only as they appear in the final composition. This area percentage selects the pricing tier. White space contributes no occupied area.

Estimated ink coverage, ink density within occupied areas, and CMYK channel percentages are displayed for reference only. They do not affect the automatic price. The analysis is a visual heuristic, not a physical measurement of Epson L3150 ink consumption. Actual ink use depends on printer driver settings, print quality, paper, color management, ink formulation, maintenance cycles, and the image.

## Deployment

This is a static site. Publish the repository root using GitHub Pages or any static Git host.

## Layout

The page uses a three-column desktop layout: a sticky left action panel (page tools, actions, status, and object list), the A4 composition workspace in the center, and informational pricing/ink panels on the right. On smaller screens, the controls move above the canvas and informational panels.
