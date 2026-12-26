# Finish the texture and preserve the gaze

**Get the low-poly photo silhouette right first.** Follow the real outline with straight cuts of varying lengths. For a round head viewed from the front, try five or six segments across the crown, then turn at the ears and cheeks. Keep the volume without a flat top, a peak, or a fringe of stray hairs. Use bolder cuts at the shoulders, hind legs, tail, and small trapezoidal paws. Keep the transparent edge clean and the fur just inside it soft.

Preserve the coat colors, lighting, and clumps of fur. Small blocks should show on the forehead and cheeks as well as the body. Let the eyes and muzzle read first, with progressively less detail toward the chest, legs, and tail. Think of the face, body, and outer fur as roughly 80, 60, and 40 on a visual scale of sharpness. These numbers have no effect on opacity or blur settings.

Compare both eyelids, pupil positions, eye sizes, head tilt, and tiny reflections with the photo. Keep natural asymmetry and the difference in size between near and far eyes. The eyes should share the fur's grain up close. Avoid solid black squares, dark rings, glassy highlights, or invented reflections. Correct misplaced eyes at the source or with a local edit. Sharpening or enlarging them can change the expression.

## Pick the right step

- **New transparent master** — Use `finish.cjs` once if the image needs consistent grain. Skip resampling if the texture is already right.
- **Eye or brow correction** — Use `gaze.cjs` on a finished 512 × 512 PNG. Skip the full-image pass for a local revision. For mouth or symbol changes, edit only that area separately.
- **Ready for delivery** — Run `png.cjs` and review the image at full size and chat size.

Run the commands from the skill directory with Node.js 18+ and ImageMagick 7 (`magick`). Set each shell variable to an actual local file path. Keep working JSON files and intermediate images in a temporary directory. Use a new PNG filename for each output. If dependencies are unavailable, check the visual targets by hand and identify any skipped tests.

Inspect each input at its actual orientation and resolution. Measure in file pixels from the top left, with x increasing rightward and y downward. Convert coordinates from any rotated or scaled preview. The scripts process local images after generation. You choose the reaction, identify the features, and supply the coordinates.

### Example settings

| Example | Finish | Gaze |
|---|---|---|
| [Finished blue-eyed kitten](../assets/curious-cat.png) | [cat-finish.json](cat-finish.json) · `grid=94`, about 5.30 px per block, `eyeMix=0.57`, `glintCap=221` | [cat-gaze.json](cat-gaze.json) · `knee=182`, `highlightSlope=0.77`, `rimLift=0` |
| Dark eyes on light fur | [finish-example.json](finish-example.json) · `grid=94`, about 5.49 px per block, `eyeMix=0.52`, `glintCap=148` | [gaze-example.json](gaze-example.json) · `knee=93`, `highlightSlope=0.53`, `rimLift=4` |

The kitten coordinates refer to a 1254 × 1254 generated master, a 469 × 384 original photo, and a 512 × 512 sticker. The dark-eye finish example uses a 1254 × 1254 master. Its separate gaze example uses a 512 × 512 base, a 648 × 574 reference, and a 1254 × 1254 edit.

**Measure every image again.** These examples illustrate the file formats and visual choices. Even if two images have the same dimensions, the eyes, contour, and symbols will be in different places. Write your own configuration without modifying the examples. The finished kitten is a visual reference only.

## A. Apply grain to a new master

Use a square, single-subject PNG with real transparency, 512–4096 px per side. Prefer a larger master with enough detail to sample.

```sh
node scripts/finish.cjs "$MASTER" --inspect
```

Confirm that component 0 is the whole pet. Identify each detached symbol and its parts by area and bounds. Then prepare `$CONFIG` in master pixels.

| Field | How to annotate it |
|---|---|
| `eyes` | Supply one ellipse per visible eye as `[cx, cy, rx, ry]`, using the center and horizontal and vertical radii. Include a narrow transition around the eye. Exclude brows, tear tracks, and glasses. Use `"eyes": []` if both eyes are shut and no pupil is visible. |
| `nose`, `mouth`, `details` | Give the nose and mouth one optional ellipse each. Reserve the `details` array for small, distinctive accessories. **Never use it to cover the chest or the whole head.** |
| `brows` | For dark strokes on pale fur only, list integer rectangles `[left, top, right, bottom]` clear of the eyes and glasses. Omit on dark fur or dark patches that the script could mistake for ink. |
| `marks` | List each detached piece to keep as `[index, dx, dy]`. Use zero offsets to leave it in place. Include a question mark's dot separately if it has its own index. Unlisted detached pieces disappear. Tears or marks connected to the subject need no entry. Keep moved symbols clear of the pet and one another. |
| `path` | Omit for a clean silhouette. Otherwise trace ordered `[x, y]` points just inside the outline, turning into paw gaps and back along the tail. The path closes automatically. A single path fills enclosed holes, so keep the master contour if the pose has any. |
| `center`, `unit` | By default, the pet and retained symbols are centered with a combined long side of about 456 px. Override with a canvas center `[x, y]` and the number of master pixels per output pixel. Leave room for a reclining pet's full width. |

```sh
node scripts/finish.cjs "$MASTER" "$CONFIG" "$OUT"
```

### Check the block size

The script prints the block width in the 512 px output. For master width `W`, the pitch is `W / grid / unit`. The dark-eye example gives `1254 / 94 / 2.43 ≈ 5.49 px`.

Omit `grid` for automatic sizing. The script keeps 94 if that gives **5.2–5.7 px** per block. Otherwise it rounds `W / unit / 5.4` to the nearest integer and clamps the result to 48–180. An explicit integer `grid` in this range stays fixed. Review the image if the reported pitch falls outside the target range. Lower the grid count if blocks look too fine, or raise it if blocks obscure features. Export again from the generated master.

### Tune the texture

- The script weights samples by alpha, boosts local contrast over a 5 × 5 neighborhood by at most ±7, and blends in 75% of a quantized value with a step of 5. It uses 3 × 3 subpixel coverage for edges. Keep natural tonal variation and skip added noise.
- Let `d` be distance from an ellipse's center in units of its radii. The original master contributes up to `eyeMix` (default 0.52) inside the eye, fading from `d=0.76` to zero at 1.18. The per-channel `glintCap` (default 148) limits just that detail layer at the center and fades out from 0.48 to 0.68. Raise it as needed for light or colored irises, up to 255. If the eyes look pasted on, check their ellipses first, then reduce `eyeMix` slightly.
- A finer grid of 258 cells across the master contributes up to 45% at the nose, 65% at the mouth, and 62% at each small accessory. Brows mix in about 30% grain at a 2.3 px pitch. Check the tongue tip, lip corners, and glasses before adjusting the entire grid.

## B. Correct the eyes or brows locally

Use `$BASE` for the finished 512 × 512 sticker, `$EYE_REF` for the same pet in the same pose, and `$EDIT` for a square generated image aligned with the base. Write to a separate path, `$REVISED`.

- **After a new finish**, use the same original photo as the eye reference. You can reuse the generated master if its eye positions, scale, and orientation align with the finished sticker. Mark the center of each eye separately in all three files. The script scales local offsets by **generated width / 512**, even if the finish used a different `unit`. If cropping or rescaling broke the alignment, prepare a matching local edit first.
- **For a revision**, generate a local edit from the selected sticker with the same framing and head proportions. Check the eye shape, lighting, and line of sight in all inputs. If glasses obscure the eye, the pose drifts, or a reliable reference is missing, resolve the local edit first. Avoid transplanting a different gaze from another frame.

Include only approved regions in `$EYE_CONFIG`. For one eye, supply one `eyes` entry. For eyes alone, omit `brows`. For brows alone, omit `eyes`. The command still takes all three image inputs.

```sh
node scripts/gaze.cjs "$BASE" "$EYE_REF" "$EDIT" "$EYE_CONFIG" "$REVISED"
```

### Eye coordinates and blending

- Each eye has a base center `pos`, base radii `radius=[rx, ry]`, and matching centers `ref` in the photo and `edit` in the generated image. Set `refScale` to reference eye width divided by base eye width. Optional `rotation=[cos θ, sin θ]` describes the angle **difference** from base to reference. It defaults to `[1, 0]`.
- Average a patch about 2 output pixels wide. The per-eye `refStep` defaults to `2 × refScale` in reference pixels. The top-level `editStep` defaults to `1.88 × scale` in generated pixels. The dark-eye example uses 2.60 and 4.60 respectively.
- The reference contributes 63% at the core and 14% near the rim, with the rest from the generated image. The script mixes in 19% of a 3 px grain layer, then blends the result into the base at up to 88%. The blend fades from `d=1.15` to 1.73. **Allow for the full 1.73× radius in both directions** when checking that protected features remain outside the mask.
- For dark eyes, the defaults retain 53% of each channel's increase above 93. Compression fades out from `d=0.56` to 0.82. Adjust `knee` and `highlightSlope` for colored irises. A slope of 1 leaves highlights uncompressed. The default `rimLift` brightens the surrounding fur by up to 4 levels. Use 0 where no lift is needed.

### Optional brow masks

For approved changes to dark brows on pale fur, give each stroke a base rectangle `box=[left, top, right, bottom]`, a line `axis=[cx, cy, slope]`, transition `radii=[rx, ry]`, and a `shift=[dx, dy]` in base pixels after scaling the edit to 512. Optional fields include a clipping line `gate` in the same format as `axis`, a transition `center`, a sampling `pitch` in generated pixels, and a local RGB limit `ceiling`. Judge any brightness correction separately for each side.

Confirm that `alphaChanges` and `changesOutsideMasks` are both zero. Review the mask placement visually, too.

## C. Verify the final PNG

Pass the file you intend to deliver. Use `"$REVISED"` instead of `"$OUT"` if you made a local correction.

```sh
node scripts/png.cjs "$OUT"
```

The check requires a single 512 × 512 PNG frame with alpha, fully transparent pixels, some pixels with alpha at least 230, and clear margins on all four sides. A `review: true` flag means the smallest margin is under 20 px or the visible long side falls outside 440–466 px. Inspect the framing before deciding whether to adjust it.

Compare with the photo at full size and at 128–160 px on both light and dark backgrounds. Check identity, gaze, paw gaps, accessories, detached symbols, halos, and any baked-in checkerboard. Report visual checks separately from script results.
