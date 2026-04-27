# Jamjari - Nimo's Great Escape: Hungry Sharks

## Overview
Jamjari is a high-stakes survival game where a custom-drawn Nimo (🐠) must dodge hungry sharks (🦈) and survive for as long as possible within a 3-minute (180s) time limit. He is joined by friendly dolphins (🐬) that roam the sea safely. As time passes, the ocean becomes increasingly dangerous with more predators appearing.

## Features
- **Custom Nimo:** Stylized orange fish with signature patterns, facing movement direction.
- **Dynamic Difficulty (Predator Scaling):**
    - **Initial State:** Starts with 3 sharks.
    - **Minute-by-Minute Scaling:** One additional shark (🦈) is added to the water every **60 seconds** of survival time.
- **Shark Predators:** Menacing sharks with open mouths and sharp teeth. Lethal to touch.
- **Dolphin Friends:** Friendly dolphins that swim gracefully across the screen. **Collision with dolphins is safe.**
- **Wise Turtle:** A rare, large turtle that appears at the 30-second mark. Safe to touch.
- **Jet Squids:** Fast-moving squids that appear after 60 seconds. Dangerous to touch.
- **Diamond Stingrays (가오리):** Large, flapping stingrays that appear after 60 seconds. Dangerous to touch.
- **Pacific Ocean Background:** Dynamic light rays, bubbles, textured seabed, seaweed, and scuttling crabs.
- **Krill (Food):** Small, pink krill shrimp for bonus points (+5).
- **Time Limit:** 3-minute (180s) survival challenge.
- **Gravity & Jump:** Classic gravity-based movement with click-to-jump.
- **Audio System:** Procedural sound generation using Web Audio API.
    - **Jump SFX:** Upward triangle wave sweep.
    - **Eat SFX:** High-pitched sine wave blip.
    - **Game Over SFX:** Descending sawtooth sweep.
    - **Background Music:** Calming procedural sine-wave melody that starts on first jump.
    - **Sound Controls:** Mute/Unmute toggle with persistence in local storage.

## Recent Changes: Scaling Challenge
1. **Added Shark Spawning:**
    - Implemented `spawnShark` to dynamically add sharks during gameplay.
    - Modified `updateGame` to ensure the number of sharks increases every minute (`3 + survivalTime/60`).
2. **Documented Predators:**
    - Explicitly listed Jet Squids and Stingrays as mid-game hazards (appearing at 60s).

## Technical Details
- **Canvas Art:** Entirely procedural for all entities.
- **Physics:** Gravity (0.8) and Jump Force (-14).
- **Logic:** Turtles and Dolphins are safe atmospheric elements. Sharks, Squids, and Stingrays are lethal.
