# README visual assets

These assets orient readers to Project 33's evidence record. They do not establish a physical result or change any claim status.

| File | Origin | Interpretation |
|---|---|---|
| [project33-cover.png](project33-cover.png) | AI-generated editorial artwork | A visual metaphor for an inspectable record; no hardware, measurements, or technical geometry are depicted. |
| [evidence-summary.jpg](evidence-summary.jpg) | Local Chromium capture of the Evidence Observatory | Public overview with the status key and measurement totals. |
| [evidence-observatory.jpg](evidence-observatory.jpg) | Browser screenshot of the published Evidence Observatory | An actual interface snapshot, not a generated mockup. The image was cropped to the overview region; its contents were not edited. |

## Evidence summary screenshot

Captured on December 12, 2026 (Eastern time) from a local preview of [the Observatory](../../../lab/observatory.html) at revision `c253fee87c6e12b3de79ef1a74050994717f44ad`. The 1440 × 674 JPEG shows the summary region at a 1440 × 900 viewport after the fonts and evidence loaded. No values were edited.

The [browser test](../../../tests/lab_browser/evidence-summary.mjs) compares the displayed totals with [the committed record](../../../lab/data/evidence.json). The image is a dated snapshot. Use the generated README counts for the current record.

## Evidence Observatory screenshot

- Source: <https://topherchris420.github.io/33/lab/observatory.html>.
- Captured: 2026-11-15 UTC.
- Image size: 1320 × 792 pixels, JPEG.
- The displayed counts matched [`lab/data/evidence.json`](../../../lab/data/evidence.json) in source revision `82db6cf3df1fe2d7f7b11d9bbe7733dffc059319`: eight claims; one contradicted; two unresolved; five supported within stated limits; zero accepted physical measurements; seven open discrepancies out of 27; eight unmeasured predictions out of eight; 72 artifacts.
- This comparison does not attest which commit the published site was serving. The image is a dated snapshot, not an automatically refreshed status badge.
- When the record changes, use the generated README fragments and current claim passports as the source of truth. Recapture this image if a new visual snapshot is needed; do not paint over its values.

## Cover artwork

Created with the built-in image generator. The original PNG is committed without content edits. It is **conceptual artwork**, not an engineering drawing or physical evidence.

Generation prompt:

> Use case: stylized-concept. Asset type: wide editorial cover for the README of Project 33, an open engineering evidence archive by Vers3Dynamics. Create a premium, understated research-publication cover, approximately 2400 by 1000, landscape. Visual: on warm off-white cotton paper, a beautifully composed still-life of several thin graphite-gray archival sheets and frosted glass sheets floating in a shallow axonometric stack on the right; the uppermost sheet contains only an abstract unlabelled ring and sparse small dots as a metaphor for an incomplete record, never a real scientific chart. Very fine soft shadows, tactile paper grain, quiet red-orange index tabs, an elegant museum catalogue feeling, practical editorial typography, very generous negative space. On the left, exact black text 'PROJECT 33' in large beautiful condensed modern sans-serif type, then below in smaller text 'THE RECORD IS THE EXPERIMENT.' Top left very small 'VERS3DYNAMICS'. Bottom left small 'OPEN ENGINEERING RECORD'. No other text. Typography must be precise, high contrast, and exceptionally legible at GitHub README size. Palette: warm ivory, graphite, a single muted vermilion accent. This is conceptual artwork, not evidence or a UI screenshot. No weapons, rockets, machinery, schematic components, measurements, graphs, circuitry, fake dashboards, glowing gradients, sci-fi imagery, logos or watermarks. The composition should look like a meticulously art-directed printed monograph cover, not generic AI concept art.
