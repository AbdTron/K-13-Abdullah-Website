# Abdullah Plaza K13

Explore an interactive 3D model of Abdullah Plaza K13 in Central Square, DHA Multan. Select a floor to see its layout, compare levels in Split view, or zoom out to find the plaza beside Central Square Park.

[Explore the live site](https://k13plaza.atrons.net) · [Watch the 7-second plaza tour](docs/screenshots/central-square-tour.mp4)

![Desktop overview of Abdullah Plaza K13 with interactive floor controls](docs/screenshots/desktop-hero.png)

## Central Square and mobile views

| Central Square in 3D | Mobile overview |
| --- | --- |
| <img src="docs/screenshots/desktop-view.png" alt="K13, parking and Central Square Park" width="690"> | <img src="docs/screenshots/mobile.png" alt="Plaza and floor selector on a phone" width="200"> |

## Project structure

- `site/` contains the static HTML, CSS, JavaScript, procedural Three.js model, floor plans and local assets.
- `docs/screenshots/` contains the live-site screenshots and a short recording of the transition to Central Square and back.
- `firebase.json` sets the Firebase Hosting public directory to `site/`.
- `.github/workflows/` contains the Firebase Hosting workflows for pull requests and pushes to `main`.

## Local preview

From the repository root, run this command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [localhost:8000](http://localhost:8000). No build step is required. The 3D viewer uses WebGL and offers a 2D fallback.

## Deployment

Pushes to `main` automatically trigger GitHub Actions to deploy `site/` to Firebase Hosting. Check the Actions tab for the deployment result. The README and preview media stay outside the hosted directory.

## License

Copyright (c) 2026 AbdTron. All rights reserved. See [LICENSE](LICENSE). Third-party licenses are included in [site/assets](site/assets/).
