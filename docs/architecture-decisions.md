# Construction decisions

## Recovery

Keep the recovered work in its own commit. Compare against that exact code. Reuse the existing Field index, scene keys, merged Batch draws, assembly addresses and explicit support links. Retain the saved version 1 bay keys as identities. Optional facade coordinates already exist on disk. Resolve legacy offsets when deriving the layout, avoiding mass changes during load. Keep dormant overrides. No new dependencies.

## Milestone 1 · openings and masonry

The final obstruction test feeds a list of reveals per floor into src/facade.ts. Glazing sits behind a cut exterior skin with jamb and sill returns. The segmented head uses the same rise as the door boards. A recessed core closes sight lines. This remains an exterior model. Tower bodies still use the original curved construction. Batch groups keep the same material draw structure.

Bed joints are keyed to the finished floor and lateral joints to the left corner. Split blocks retain the parent colour and shape. Terrain can add courses below the datum. Extending the left edge still shifts the pattern in world space. Automatic roof course counts and bay divisions can change discretely.

Dragging projects onto the plane of the original contact with a preserved grab offset. The same row keeps its owner ID across bay boundaries. Shift after starting the drag aligns to automatic centres. Neighbouring manual openings reserve intervals. An undersized facade can temporarily hide a conflicting choice. Only free placements remain active beyond the current bay count. No save rewrite. Active geometry bypasses the assembly interpolator to avoid tweening incompatible cut vertices. A replacement mesh updates its world transform before another pointer event can pick it.

## Milestone 1 · fitting controls

Generate interaction anchors only for visible door and window cuts. Project the clear width and head to screen space. Freeze each projected axis and scale at press, with a 48 px minimum travel per unit. A window grows about its centre and a door grows from its threshold. The same constraint solver drives keyboard, slider and grip. Size edits pin an automatic fitting. Clearance governs accessories independently of free pane width. Automatic neighbours can slide up to 44% of their bay width to avoid a conflict before suppression. This is local and deterministic.

## Supported lean-to roofs

Use the saved support ID and the host wall in the wing's local coordinates. An aligned, fully supported high edge below the plate gets a folded flashing strip instead of a free ridge. The outer verge returns at the corner. Trim against the same plane across the full overhang so the last few centimetres cannot pass the window. Keep the slab footprint intact. Misses, over-height ridges, detached roofs, angled overlaps and towers continue through the existing hull path. A cut against a wall does not solve a roof valley.

## Identity during small edits

A fixed gauge measured from the ridge and rear verge now locates the joints on gabled, offset and shed roofs. When the last tile would be a thin sliver, its neighbour takes up the remainder. Stagger, overlap, wear and material variation follow the row and column. The short side of an extreme offset keeps at least four rows. Finials have separate assembly IDs. This addresses re-spacing across the whole slope. Bow still responds to the shape and a moving rear edge still moves the reference. Hip and tower roofs use different generators.

The renderer computes each opening's dimensions once and shares them between its cut, grips and joinery. Each non-masonry window takes the shutter choice in the same place in its random sequence regardless of clearance. This can change the old planting on a narrow window once on upgrade. Future clearance changes no longer reroll the planter. If another manual opening shares the row, growth stops at the available width in the current gap. The position solver can still find another gap when the player deliberately moves the opening.

## Cottage style selection and ground cover

The palette in src/ui.ts chooses initial values from src/design.ts. Mix uses the usual footprint and starts with Orchard for the initial tool seed. A pinned choice sets its own width, depth, height, pitch, profile, eaves, bow, colours, finish and detail seed. Drawing between corners scales rise by the starting pitch-to-width ratio within the supported range. A linked wing inherits the parent finish and bypasses the palette. Selection lives in the editor. The world still stores ordinary version 1 buildings, so a palette adjustment cannot reset a saved roof or footprint.

Small Timber houses now show more limewash below the truss. This also changes the appearance of existing Timber saves. Recesses, leadwork, latch rings, stone corners and climbers use generated geometry. Roof colours vary across neighbouring tiles and plaster shading uses local coordinates so turning a house carries the mottling with it.

Field.at returns a garden weight about 0.11 to 1.07 units outside a building, excluding passages and lifts of 1.8 or more. In src/garden.ts, deterministic clumps of folded leaves and flower spires share the grass wind layer. Roads, reserved stairs, water, clearing masks and snow restrict them. The border regenerates on commit, leaving the previous edge visible during a drag. Moving a building restores the old plot according to its underlying terrain and brush strokes. The rounded tree generator is unchanged.

## Dragging, carving and individual finishes

A shallow catch aligns house walls with 0.14 units of overlap. The saved locations remain independent. Hold Shift after starting a move to avoid the catch. Deeper overlaps remain possible. The same dock calculation runs on the preview and the final gesture. Q turns by 90 degrees. Roof ends derive from the nearby shapes, angles and finished heights each time. Matching inline gables omit their internal verges, comparable side pitches share a gutter, and a lower perpendicular gable can extend to the main ridge. The valley follows the intersection of both bowed sections. The existing hull cut handles other intersections. A supported lean-to retains its explicit attachment.

An optional front or side arch subtracts a convex barrel through all wall batches. Its stone lining follows the same chord planes. Width, height and normalized position adapt to available wall space. Door approaches avoid the mouth and ground cover respects the landing. No interior room simulation. New controls are optional version 1 fields. Painting works with the ordinary finish properties and group selection. Wheel motion previews the colour and releasing commits a single edit.

## Structures, material response and the sand site

The two new open crowns divide the saved rise between the gallery and its cap. Roof selection can change the crown on an old tower. A high neighbouring roof keeps the open gallery clear of the solid cone cut. Round wall flashing traces the adjoining cottage slope. The gable solver can return short exposed corners when an incoming gable is slightly wider than its support. Rotations within 4.5 degrees of a compatible facing catch on contact. Joined roofs bypass the assembly tween while the player moves a connected shape.

Sand Hills is appended to the landscape list to preserve the eight previous default seeds. Terrain sampling, foundation heights, painting and paths use the same relief. An optional weathering value defaults to 0.52. Paint chips, runoff and the darker under-eave band use local coordinates. The weight also controls projecting brick remnants and scattered chips at ground level. The ground still observes clearing masks, steps, water and paths. The original rounded tree geometry remains in use.

## Shaping a run and setting a gate back into the wall

For each roof gesture the editor finds reciprocal end connections in the committed world. It follows those connections to the ends of the run. The preview and final edit use the same starting geometry, so changing the first roof cannot break a link midway through a drag. Only the adjusted dimensions propagate. A valley, gutter or unrelated neighbour stops the traversal. Undo restores the entire edit. Explicit group edits keep their existing behaviour. **Shape shared ridge** is an editor preference, initially on. The world file needs no new links.

For a through arch, both faces are open. Optional version 1 fields `cutDepth` and `cutBack` stop the cut inside the wall and select its entrance. The reach is bounded by the current footprint to leave at least 0.51 units at the back. The barrel and its lining use up to 29 matching chords, leaving two jambs and a stop plane within the clipper's 32-plane mask. A planked double gate follows the arch with its hardware facing the selected entrance. The lantern sits under the arch and uses the existing night lighting. The gates are static.

Automatic windows can narrow and move away from the opening. A manual fitting that cannot fit stays in the save and returns when the wall clears. Reversing a recessed gate releases the opposite wall. The operation supports a single rectangular house with one arch. An elevated arcade uses its separate Archway control.
