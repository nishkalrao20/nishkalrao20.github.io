# Studio portrait guide

Use this brief when creating or revising a portrait for Influences. Use the published Influences portraits as the style reference, especially Emmy Noether in `src/fieldnotes/influences.ts`.

## Start with the photograph

Use a separate original photograph for each person. Crop it to show the head and shoulders at a size where you can read the eyes. Keep the head angle, gaze, expression, asymmetry and distinctive details visible in the original. If a headdress is cut off, retain the crop. For a small change such as the corner of a smile, edit the existing curves locally.

## Capture the likeness

Give the image tool two images in this order: the person's photograph for likeness and one accepted portrait for the pen style. Make one drawing per person on transparency. This prompt is a starting point. Replace the bracketed descriptions with observations from the photograph.

> Draw the person in the first photograph as a fine monochrome ink portrait. Use the second drawing only for the linework. Follow the actual head angle, eye direction, eyelid shapes, nose, jaw and mouth. Preserve [the specific expression] and [one or two identifying details]. Use smooth, economical contours and slightly stronger ink at the upper lids, brows, nostrils and lip seam. Let a few directional strokes describe the hair and clothes. Leave the background and open areas of the drawing transparent. Omit tonal shading, crosshatching, lettering and invented details. Frame the head and shoulders with room around them.

Inspect the result beside the original before simplifying it. The rejected engravings covered the open paper with hatching. The first sparse redraws lost expressions when facial features were reduced to generic arcs. Retain the individual shapes and vary line weight where it helps them read at carousel size.

## Match the Influences linework

When a likeness already works, trace over that drawing at its original aspect ratio. Align the eyelids, pupils, mouth corners, nose and jaw before editing the hair or fabric.

Reduce locks of hair to a silhouette and a few directional curves. Follow the actual lip seam, upper lid and iris, retaining the small asymmetries that carry expression. Leave open paper around these marks and between the folds of clothing. The natural head tilt and the shape of the smile matter more than the number of strokes.

Store the final drawing in the person’s `viewBox` and `paths`. Use the same unfilled Bézier strokes, round caps, round joins, `currentColor`, and lower-edge fade as `src/components/Portrait.astro` uses for Influences. Keep the viewBox height near the Influences reference so its primary and detail strokes have similar weight at carousel size. Put the main contours first, since the renderer also uses the first paths for its moving dots.

Keep the established slide ID, name, note, links and credit in `src/fieldnotes/influences.ts`.

## Review the likeness and the series

Compare the full drawing beside its original, then view it beside Emmy Noether at the same carousel height. Check the direction of the gaze, the mouth corners, the silhouette, head size and density of ink. Check the actual page on a narrow screen and in both themes.
