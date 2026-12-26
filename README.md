# Pet Pixel Stickers

**Agent Skill · Low-Poly Pet Stickers**

Turn a pet photo into a transparent chat sticker that keeps the original gaze, head tilt, and coat markings.

<p align="center">
  <img src="skills/pet-pixel-stickers/assets/curious-cat.png" width="300" height="300" alt="A blue-eyed kitten tilting its head under two uneven brows, with two question marks beside its ear">
</p>

### Why this kitten looks puzzled

The head tilt, direct gaze, and tiny closed mouth already suggest a question. One raised brow and two question marks carry that expression into a small chat bubble. The straight edges simplify the silhouette while the fine square texture preserves the white blaze and gray mask.

This is a finished 512 × 512 PNG made from a pet photo with an image editor and the included finishing scripts. The original photo stays private.

## Quick start

Use an agent that can inspect photos, edit an image using references, and return a transparent PNG. The local finishing tools need Node.js 18+ and ImageMagick 7 with the `magick` command on your path.

```sh
npx skills add JessicaLiu996/pet-pixel-stickers
```

Attach a photo, then try this request.

> Use $pet-pixel-stickers to make a reaction sticker from this photo. Pick the expression that fits the pet's face. Keep the gaze and posture, use subtle pixel blocks on the cheeks and chest, and export one transparent PNG.

Expect one standalone 512 × 512 sticker per photo. For a revision, attach the version you want to keep and specify the area to change.

## How it works

1. **Read the pose.** The [expression guide](skills/pet-pixel-stickers/references/expressions.md) pairs mouth shape, gaze and posture with brows and small accents. A tilted head can read as curious, affectionate or sad.
2. **Cut the silhouette.** The agent directs the editor to follow the pet's shape with straight segments and keep natural lighting inside the outline.
3. **Finish the texture.** The agent marks the contour and features on the generated master. The [finishing tools](skills/pet-pixel-stickers/references/finish.md) adjust the grain to the crop, support local eye corrections and check the transparent margins.

The scripts run locally on existing images. They do not detect landmarks or generate images on their own. A hosted image editor may process the input remotely. Use photos you have permission to share with your editor.

## Check the example

To verify a checkout with Node.js and ImageMagick installed, run the following commands.

```sh
cd skills/pet-pixel-stickers
node scripts/png.cjs assets/curious-cat.png
```

The included sticker has a visible long side of 456 px and transparent margins of 39, 28, 36 and 28 px in left, top, right and bottom order. The check reports `review: false`. Likeness and expression still need a visual comparison with the source photo.

For a local regression check, run `node test/smoke.cjs` from the repository root. It checks the example and uses a temporary synthetic mask to test grid sizing, detached accents, invalid input, and overwrite protection.

## License

[MIT](LICENSE)
