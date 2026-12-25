"use strict";
{
/* =====================================================================
   DRAGON DASH - 25-track campaign, combat, levelling, shop

   CONTENTS
     1  CONFIG         every tuning number for flight, camera and race
     2  UTILS          math, seeded random, storage
     3  DATA           themes, worlds, rivals, tracks, abilities, gear, skins, stats
     4  TRACK          waypoints -> spline -> walls, racing line, gates
     5  ELEMENTS       rings, orbs, scales and every hazard
     6  DRAGON         flight physics, body-check, tail
     7  PILOTS         player and AI brains (both fill in dragon.ctl)
     8  INPUT          keyboard, mouse, touch
     9  FX / AUDIO     particles and synthesised sound
    10  CAMERA
    11  ART            procedural textures, sprites and the dragon rig
    12  RENDERER       world drawing order
    13  HUD
    14  RACE           grid, laps, placement, combat, rewards
    15  GAME           screens, loop

   Tracks, rivals, gear, skins and abilities are plain data in section 3.
   ===================================================================== */

