# Cottage review

## Baseline

The [first Cottage click](cottage/worlds/brook.json) at 640,425 on a fresh 1280 × 800 profile yields a 4.25 × 3.46 timber cottage. [Low](cottage/before/brook-low.jpg) shows the sky under its dormer. [Close](cottage/before/brook-close.jpg) shows the unbroken plaster around shallow dark lattice panes. [Stone](cottage/before/stone-close.jpg) shows stretched, regular blocks and projecting white frames. [Workshop](workshop/after/benchmark-low.jpg) to [recovered](cottage/before/benchmark-low.jpg) already gains a projecting upper floor. Keep these changes. Capture using ART_DIR=docs/cottage node scripts/construction.mjs brook brook-close brook-low brook-morning stone-close benchmark-low benchmark-close on each build. Identical JSON per pair, reduced motion, Balanced, 1280 × 800, same camera and hour. Animation phase can vary.

## Reference observations

[Historic England's Bourton model](https://historicengland.org.uk/listing/the-list/list-entry/1413021) uses inset glass, incised courses and actual miniature stone slates at 1/9 scale. Prioritize the recess, course joints and visible eave edge over surface noise. [Bovey Tracey](https://historicengland.org.uk/listing/the-list/list-entry/1097437) has a hood mould over an upper light. [Alsace](https://www.wineroute.alsace/sit/224005431-traditional-timber-framed-house/) separates a stone base from expressed timber above. [Stanford's miniature focus study](https://graphics.stanford.edu/courses/cs478/lectures/01252012_focus-metering.pdf#page=14) illustrates selective focus. Protect readable facade detail. [Woodland structure](https://www.open.edu/openlearn/mod/oucontent/view.php?id=2163&section=1.1) distinguishes the understorey from tall canopy. Keep foreground growth below key sightlines.

The [store](https://store.steampowered.com/app/2198150/Tiny_Glade/) describes gridless construction and automatic detail. The [developer interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games) traces it to a procedural wall. Test whether small edits preserve individual details. In the [Steam gallery](https://steamcommunity.com/app/2198150/screenshots/) ridge rider's waterside house sits in a patch of light beneath dark trees, with steps continuing onto a pale curving bank. Also checked the [discussion index](https://steamcommunity.com/app/2198150/discussions/). Sampled [Tiny Blocksmith's recording near 8m44s](https://www.youtube.com/watch?v=XDI4F6EmQQo&t=524s) in the browser, muted. A small projecting roof on a tall gable shows a vertical arrow, then an outline with local controls. By 8m49s the controls clear, leaving the roof projection visible. This suggests showing handles only during an edit. I did not watch the entire recording or measure input latency from it.

## Cottage iteration

| Same scene | Recovered | Revised |
| --- | --- | --- |
| brook | ![Recovered brook](cottage/before/brook.jpg) | ![Revised brook](cottage/after/brook.jpg) |
| brook-close | ![Recovered brook-close](cottage/before/brook-close.jpg) | ![Revised brook-close](cottage/after/brook-close.jpg) |
| brook-low | ![Recovered brook-low](cottage/before/brook-low.jpg) | ![Revised brook-low](cottage/after/brook-low.jpg) |
| brook-morning | ![Recovered brook-morning](cottage/before/brook-morning.jpg) | ![Revised brook-morning](cottage/after/brook-morning.jpg) |
| benchmark-low | ![Recovered benchmark-low](cottage/before/benchmark-low.jpg) | ![Revised benchmark-low](cottage/after/benchmark-low.jpg) |
| benchmark-close | ![Recovered benchmark-close](cottage/before/benchmark-close.jpg) | ![Revised benchmark-close](cottage/after/benchmark-close.jpg) |
| stone-close | ![Recovered stone-close](cottage/before/stone-close.jpg) | ![Revised stone-close](cottage/after/stone-close.jpg) |

The first pass closed the dormer and inset the lights, but the front silhouette still read as a thin brown border. The second added projecting clay verges, a layered hood, knees under the plate, a sill rail and more sky return in glass. The low view now separates the clay edge from its timber support. The stone close-up shows a deeper side reveal and finer stone courses. At wide range the roof outline and dark frame carry more of the effect than the masonry. The hip still has a very straight eave. The benchmark wing meets the house below a conspicuous sliver of wall. No claim of general roof union.

### Direct control check

[Recording](cottage/build.mp4) · [Resulting world](cottage/worlds/joinery.json) · [Handles](cottage/handles.jpg)

The first run shifted the door into the right bay at about 5 seconds. After adding the local clearance adjustment the second export contains a Cross window at -0.266 and a grounded door at +0.063 on the front wall. The 25.68 s recording shows resize and move around 2–8 s, wall and roof edits, extension and history around 8–14 s, then a Focus approach. Sampled the recording at two-second intervals and listened to a 3.5 s excerpt of the quiet construction taps. The right edge of the wing is cropped early in the Focus transition. Capture using ART_DIR set to an empty folder and node scripts/gameplay.mjs --cottage.

### Wing and very close studies

| View | Earlier | Revised |
| --- | --- | --- |
| Cottage at distance 12, from recovery | ![Before](cottage/before/brook-detail.jpg) | ![After](cottage/after/brook-detail.jpg) |
| Wings from 9767ee4 | ![Before](cottage/before/wings.jpg) | ![After](cottage/after/wings.jpg) |
| Wing contact from 9767ee4 | ![Before](cottage/before/wings-close.jpg) | ![After](cottage/after/wings-close.jpg) |
| Opposite side from 9767ee4 | ![Before](cottage/before/wings-gold.jpg) | ![After](cottage/after/wings-gold.jpg) |

The high end of the right wing projected a finial through the gable and overlapped the top right light. A first attempt missed the case with a flush footprint and an overhanging verge. The second returns the whole assembly to the wall. The other side retains its full overhang where there is room. At distance 12 the ordinary cottage now shows visibly inset leading and a heavier rake. The lime panels still look uniformly smooth and the lattice has thin, high-contrast lines.
