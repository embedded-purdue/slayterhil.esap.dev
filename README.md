# slayterHIL project showcase & flight sandbox

Standalone browser simulation, independent of bare-metal firmware and physical hardware. Includes takeoff, landing, position hold, orbit, manual controls, telemetry, altitude trace, and combinable fault injection.

Serve the static files with `python3 -m http.server 8000 --directory dist`, then open http://localhost:8000. JavaScript modules require HTTP serving.

Move with WASD, arrow keys, or touch direction buttons. Q/E changes yaw. Inject motor failure, GPS dropout, IMU bias, battery sag, or a three-second gust. Pause freezes simulation time; reset restores the flight and clears faults.

`dist/physics.mjs` contains the illustrative dynamics separately from the UI. This is not the repository's real flight simulator or an engineering validation tool.

The showcase introduces the HIL feedback loop and the four project subteams: Test Automation, Flight Simulation, HIL Node, and DUT. Tools are grounded in the linked project documentation; the DUT Zephyr platform comes from the project owner. The dashboard framework is left unspecified. The existing sandbox remains independent of the real hardware loop.

Visual direction: Shield AI-inspired cinematic dark hero, original SVG airframe artwork, oversized typography, and contrasting system/team sections. Existing flight simulation controls and physics are preserved.

The hero includes an interactive WebGL portrait drone. Drag or use arrow keys to orbit, scroll or press +/- to zoom, and use the rotation/reset buttons. `dist/models/portrait-drone.glb` is a self-contained 3D model with the two root JPG portraits embedded on opposite sides of a raised head. Rebuild it with `python3 tools/build-drone.py` (NumPy required). The viewer has no external library dependencies; serve through HTTP using the command above.
