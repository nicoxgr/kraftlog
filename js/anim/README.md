# Writing exercise animations

Every exercise is a small definition: two or more **poses**, a **sequence** through them, and the **gear** around the figure. No keyframe files, no models.
Definitions live in `moves/<group>.js` (group = section in `data/exercises.js`). Each file exports

```js
export const MOVES = { family, ... };                       // name -> (options) => definition
export const ANIM  = { 'exercise-id': ['family', { ... }] } // every exercise of the section, options may be omitted
```

A definition:

```js
{
  view: { yaw, pitch, pad, alt, at, zoom, include },   // camera. yaw 0 = front, 90 = left side of the figure, 180 = back. pad = margin in m. include = extra points [[x, y, z], ...] that must stay in the frame (machine parts). alt = second view of the contact sheet
  poses: { a: {...}, b: {...} },               // the first pose is the start
  seq: [['b', 1.7, 'Label'], ['b', 0.25, 'Label'], ['a', 1.1, 'Label']],   // [target pose, seconds, short German label]. Must end in the start pose
  drive(pose, kit) {},                         // optional: sets levers/slides from numeric pose fields and derives hands or feet from them
  gear(k) {},                                  // builds the equipment, k = Kit (gear.js)
  thumb: 1.2,                                  // optional: second that makes the best still image
}
```

Look at the existing families first: `press.js` (bench, bar, dumbbells, smith), `squat.js` (squat, sliding leg press, rotating leg extension), `pull.js` (cable tower), `curl.js`, `raise.js`.

## Coordinates and poses

Metres and degrees. X = the figure's **left**, Y = up, Z = where it faces. Floor at y = 0. The figure is about 1.78 m tall, hip joint height standing 0.94, shoulder joint 0.48 above the hip, 0.198 to the side. Arm length shoulder to grip centre about 0.65 (upper arm 0.30, forearm 0.265). Thigh 0.435, shin 0.42, sole 0.085 below the ankle. Trunk depth: about 0.12 behind the spine line to the back, 0.13 to the chest.

| field | meaning |
|---|---|
| `pelvis: { p: [x,y,z], r: [pitch, yaw, roll] }` | hip centre and trunk orientation. pitch + = leaning forward, −90 = lying on the back with the head towards −Z, 90 = face down with the head towards +Z. yaw + = turned to its left. roll + = tilted to its right |
| `spine`, `chest`, `neck: [flex, side, twist]` | additional bend per segment. flex + = rounding forward, side + = to its left, twist + = to its left |
| `arms` / `armL`, `armR` | both arms mirrored, or separately. Values are always written for the left side: positive x = outwards |
| `legs` / `legL`, `legR` | same for the legs |
| `hands` / `handL`, `handR` | `'fist'` (default) or `'open'` |

**Arm, forward kinematics** (free swinging movements like raises, curls): `el` elevation of the upper arm (0 hanging, 90 horizontal, 180 overhead), `az` plane (0 front, 90 side, 180 back), `rot` external rotation, `elbow` flexion, `pro` forearm (0 neutral, 90 pronated, −90 supinated), `wrist`, `shrug`, `protract` (negative = shoulder blades together), `auto: false` turns off the automatic shoulder elevation above 50°.

**Arm, inverse kinematics** (hands on a bar, handle, floor): `grip: [x,y,z]` centre of the closed hand, or `palm` for a flat hand. `thumb` = direction from the little finger to the thumb (overhand on a bar `[-1,0,0]`, underhand `[1,0,0]`, neutral facing forward `[0,0,1]` or, arms overhead, `[0,0,-1]`). `pole` = direction the elbow points to. `fingers` = finger direction for a flat palm. `space: 'chest'` makes grip/thumb/pole relative to the chest (bar on the back, hands behind the head).

**Leg IK**: `foot: [x,y,z]` point of the sole below the ankle, `yaw` toes out, `pitch` toes down (−90 = sole against a vertical plate in front), `roll`, `tip` heel raised, standing on the ball of the foot, `pole` knee direction. **Leg FK**: `el`, `az`, `rot`, `knee`, `ankle` (+ = plantar flexion), `toe`.

Poses may carry extra numbers (`sled`, `k`, …). They are interpolated too, `drive` reads them.

`moves/lib.js` has base poses (`stand`, `hinge`, `sit`, `onBench`, `supine`, `prone`, `plank`), `mix()` for merging, `mirror()` and sequences (`downUp`, `upDown`, `isometric`, `alternate`).

## Gear

See the comments in `gear.js`. Held things follow the hands automatically: `k.dumbbells({ sides })`, `k.sharedDumbbell()`, `k.barbell({ kind, plates, len, inner })`, `k.kettlebell()`, `k.plate()`. Stations: `k.bench({ y, back, … })`, `k.rack`, `k.smith`, `k.pullupBar`, `k.dipBars`, `k.plyo`, `k.floorMat`, `k.ball`, `k.foamRoller`. Machines: `k.stack`, `k.tower` + `k.cable(from, hook)`, hooks from `k.attachment()`, `k.handle()`, `k.cuff()`; `k.lever(pivot, axis)` for rotating arms and `k.slide(origin, dir)` for sleds, both take children via `parent: x.group`. Hands or feet on a moving part: compute `lever.world([x,y,z])` in `drive` and write it into the pose. Free form: `k.box`, `k.pad`, `k.rod`, `k.beam`, `k.tube`, `k.roller`, `k.disc`, `k.band`.

## Checking

```sh
. ~/.cache/kraftlog-libs/env.sh     # only on the home server: library paths for the browser
node tools/render.mjs ex /tmp/x.png bankdruecken-lh bankdruecken-kh       # up to 5 per sheet stays readable
node tools/render.mjs ex /tmp/x.png bankdruecken-lh --big --yaw=120       # closer, other angle
node tools/render.mjs sheet /tmp/x.png press '["benchPress",{"back":45}]'
```

Red header = IK target out of reach by more than 6 mm, or a joint below the floor. Then look at the picture:

1. Is it recognisable at first glance, also in the still at the end of the first movement (that is the list preview)?
2. Is the technique right? Range of motion, joint paths, grip, trunk angle, elbow and knee direction, what moves and what stays still.
3. Does the figure touch the equipment where it should (hands, back, seat, feet) without sinking in or floating? Does anything pass through the body?
4. Does the machine look like the real one and move plausibly (lever pivot at the joint, cable from the pulley, stack rises when pulled)?
5. Does the camera show the relevant joint and is nothing important hidden or cut off?
