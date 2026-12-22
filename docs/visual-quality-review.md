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
