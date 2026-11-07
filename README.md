# NEXUS Experience 3.5

**AI-powered hand gesture interaction · Real-time visual effects · Touch-free AR mini-games**

NEXUS Experience 3.5 is a **local web application** combining two interactive experiences and a small AR gaming hub. A Python backend owns **one webcam** and runs **one MediaPipe Hand Landmarker model**, while the frontend renders visual effects and game interactions in Chrome.

> **Deployment note:** This is **not a standalone static GitHub Pages website**. The Python process, MediaPipe model, and webcam API must be running locally. GitHub is used here to host and version the **source code**, not a live online Python service.

## Features

| Module | What it does |
|---|---|
| **AI Nebula — Free Experience** | Unlimited cosmic particles, gesture-controlled effects and visuals |
| **Doctor Strange — Free Experience** | Live camera-based magic shields, energy orb, energy stream and burst VFX |
| **Nebula Arcade — Planet Architect** | Pick up a virtual planet with pinch and position it in the correct orbit |
| **Nebula Arcade — Crystal Reconstruction** | Grab and place crystal shards to rebuild the structure |

**Latest navigation:** Swipe left/right to change the highlighted menu selection, **pinch thumb + index** to open it. Back navigation is via the on-screen button or **Esc** only (no fist-to-back gesture). Games start with a **3 → 2 → 1 countdown** and display live camera/hand landmarks while playing. Mystic Arcade has been removed from this version.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, Canvas 2D effects
- **Backend:** Python 3.11, `http.server` on `127.0.0.1:8900`
- **Hand tracking:** Google MediaPipe Hand Landmarker (`doctor_strange/hand_landmarker.task`)
- **Camera and frame processing:** OpenCV + NumPy

## Requirements

- Windows 10/11, a working webcam and Chrome or Edge
- **Python 3.11** recommended
- Internet connection **for initial Python dependency installation only**
- Good room lighting for stable gesture recognition

## Quick start (Windows)

1. Download the source or clone the repository.
2. Run `SETUP_FIRST.bat` **once** to create a virtual environment and install dependencies.
3. Run `START_NEXUS.bat` to start the server.
4. Open **http://127.0.0.1:8900/** in Chrome.
5. Show your hand to the webcam. Use **swipe to navigate**, **pinch to select**, and in games **pinch/drag/release** to move objects.

To stop the project, close its Command Prompt window or press **Ctrl+C** in that window. If port 8900 is already busy, stop the previously running NEXUS instance first.

## Gameplay

**Planet Architect:** Position your palm over a planet → pinch to grab → move toward matching orbit → open fingers to release.

**Crystal Reconstruction:** Use the same grab–move–release mechanic to place crystal fragments into numbered targets.

Both mini-games provide a 30-second task, scoring and retry. Mouse/keyboard fallback is available during testing.

## Project structure

```text
NEXUS-Experience-3.5/
├── index.html                  # Main launcher
├── launcher.py                 # Python HTTP server and shared webcam tracker
├── gesture-nav.js              # Swipe & pinch navigation
├── hand-hud.js                 # Hand-landmark hologram preview
├── nebula/
│   ├── index.html             # Original unlimited Nebula experience
│   └── ...
├── doctor.html                 # Doctor Strange VFX interface
├── doctor-ui.js
├── doctor_strange/
│   ├── main.py                # Python VFX renderer
│   ├── hand_landmarker.task   # MediaPipe model asset
│   ├── requirements.txt
│   └── assets/
├── nebula-hub.html             # Nebula mini-game selection
├── arcade/                    # Individual game canvas and logic
├── assets/                    # Portal images
├── audio/                     # Local sound files
├── SETUP_FIRST.bat
├── START_NEXUS.bat
└── .gitignore
```

## Troubleshooting

- **Camera says offline:** Close Zoom/Meet/Teams and any other app using your webcam, then restart the NEXUS Python server.
- **No gestures recognized:** Ensure the camera preview shows your hands, raise ambient lighting, and move your palm fully inside the camera frame.
- **Game doesn't open:** Test clicking the selected card or pressing Enter; confirm the Python server is running.
- **`python`/`mediapipe` missing:** Run `SETUP_FIRST.bat` using Python 3.11.
- **Port 8900 is in use:** Close the previous NEXUS server before starting another.
- **GitHub Pages doesn't run the app:** Normal. It hosts static files only and does not run this project's Python backend.

## Third-party work and attribution

This project integrates and adapts earlier open-source concepts/assets. See **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)** and the existing `doctor_strange/LICENSE`, `doctor_strange/README.md`, and `nebula/README.md` before redistributing.

**License:** A blanket license for the entire combined repository has **not been assigned** here. Follow the licenses and copyright notices of each incorporated component; decide on a repository-wide license only after reviewing rights to all included code, media and assets.
