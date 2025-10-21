# 2D Crowd Simulator

Minimal 2D crowd / density simulator built with WebGL.

## Overview
This project generates a random triangulation of a rectangular scene, places a rectangular obstacle, and populates the free triangles with "people". Each triangle is color-coded by local population density relative to a target density.

- Main logic and data structures: [`Point`, `Edge`, `Triangle`, `Obstacle`](Source/app.js)
- Interaction helpers and mouse/keyboard handlers: [`setupEventListeners`, `screenToWorld`, rotate/scale/translate helpers](Source/utils.js)
- Simple WebGL rendering pipeline: [`initWebGL`, render loop and draw code](Source/app.js)

## Run / Development
1. Open the preview in a browser by serving the `Source/` folder. From the `Source` directory run a simple static server, for example:
   ```sh
   python -m http.server 8000