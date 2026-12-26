---
name: pet-pixel-stickers
description: "Turn real pet photos into low-poly reaction stickers with straight-cut silhouettes, subtly pixelated PS1-style photo textures, and expressions matched to the original gaze and pose. Use for Sillypoly pet stickers, transparent chat emoji, sets of separate PNGs, or targeted edits to eyes, brows, accents, and texture."
---

# Low-poly pet stickers

**Start with the low-poly silhouette.** At chat size, a few straight cuts should capture this particular pet's pose. At full size, the real coat colors should break into small, soft squares on the cheeks and chest. Add a reaction that still makes sense when the drawn accents are hidden. Default to one independent 512 × 512 transparent PNG per photo.

## Read the photo

1. Inspect the actual input in the correct orientation. Distinguish the identity photo, any same-pose eye reference, the requested revision base, and style examples. If the user selected a previous output, find that exact version. Ask only if the choice remains ambiguous. For advice, describe the match. For a production request, make the sticker.
2. Identify the face width, ear placement, markings, head tilt, eye spacing and color, pupil direction, muzzle proportions, mouth shape, posture and occlusions. Keep all visible limbs, paw gaps, tail and accessories. End a portrait at the chest if the photo does. If a full body is required and missing, look for another supplied photo of the same pet before inventing anatomy.
3. Choose the reaction that requires the least change. Start with the mouth and eyes, then consider the posture and context. Use the [expression guide](references/expressions.md) for the combination. Honor a requested emotion while preserving recognizable cues.
4. Inspect the [curious kitten](assets/curious-cat.png) for the silhouette, grain on the cheeks and chest, softness of the eyes and weight of the strokes. Use the user's selected examples first. Transfer only the relevant styling. Preserve the animal in the input.

## Make the master

- **Shape.** Follow the crown with a few straight segments of different lengths. Turn at the ears, cheeks, jaw, and shoulders. Preserve the natural volume of a round head and the unequal height of tilted ears. Use bolder cuts along the chest, back, tail, and paws. Remove stray hairs and outlines. Keep the interior free of triangular shading, sculpted facets and glossy toy lighting.
- **Texture.** Preserve the lighting, markings and broad direction of fur clumps. Keep subtle, low-contrast square cells visible on the forehead and cheeks. Reduce fine strands further on the neck, chest, legs and tail. Soften texture just inside the crisp transparent edge. Avoid oversized mosaic tiles, visible grid lines, smooth plastic surfaces and uniform blur.
- **Gaze and reaction.** Keep eyelids, pupils, small reflections and differences between the eyes. Let the eyes share the coat's grain and retain contrast at the nose. Avoid glassy pasted eyes. Angle short, thick, slightly textured brows with the head. Leave a small gap between symbols and ears. Keep the mouth consistent with the expression.
- **Editing.** Use a reference-aware image editor with transparent output. With built-in ImageGen, use one edit per photo and set `transparent_background: true`. Inspect local references before passing `referenced_image_paths`. In the prompt, assign each input a role. Specify which photo controls likeness and pose, which examples guide silhouette and grain, where the contour turns, and which accents to draw. Keep one subject, necessary props and clear padding. Omit scenes, shadows, captions, contact sheets and painted checkerboards.

## Finish and revise

Read the [finishing guide](references/finish.md) for exact settings, measurements and commands. Run scripts from this skill directory. Use new output paths.

- For a new image, compare the shape and identity first. Trace an angular path where needed. If the face or anatomy drifted, return to the original photo. Inspect detached accents, including dots. Measure each eye, nose and mouth on this master. Run `scripts/finish.cjs` once if it needs a consistent grain. Keep extra detail masks off the chest and forehead. If the gaze still drifts, use `scripts/gaze.cjs` only with a registered same-pose reference.
- For a revision, start from the exact approved PNG and freeze everything outside the requested area. For eye-only edits, skip full-image sampling and omit brow parameters. Verify unchanged alpha and zero pixel changes outside the masks. For mouth or symbol revisions, edit just that region separately.

## Verify the delivery

1. Compare the pose, face, eyes, markings, limbs and props to the original. Check the cheeks, chest and eyes separately at 100%. Look for small blocks in the chest and readable features. Check the reaction, symbol dots, outline and paw gaps at 128–160 px on both light and dark backgrounds.
2. Run `node scripts/png.cjs sticker.png` for the default export. Fix failures and recheck. Distinguish visual review from automated checks and report any skipped checks.
3. Preserve the original and approved versions. Show only requested outputs. Preview and link the same standalone PNG. Supply a sheet only on request.
