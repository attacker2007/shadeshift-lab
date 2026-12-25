# ShadeShift Lab

An interactive outdoor-space planner for exploring where people can sit in the shade. Move trees, buildings and seats on an overhead courtyard plan, scrub solar time, and compare hourly seat coverage.

**Live demo:** https://attacker2007.github.io/shadeshift-lab/

## Get started

Open the live demo or run locally with Node.js 18 or newer.

```sh
npm start
```

Visit http://127.0.0.1:4173. You can also open `index.html` directly. No installation, API keys, or network requests are needed.

## Using the planner

1. Set the latitude and date under Sun conditions.
2. Drag objects on the plan, or select one to edit its dimensions. Keyboard users can Tab to an object, press Enter to select it, and use arrow keys to move it.
3. Scrub the sun clock, play the day, or select an hourly bar to inspect seat coverage.
4. Export a JSON plan to keep or share it. Import restores the plan. Changes are stored in the current browser when local storage is available.
5. Undo edits or restore the sample plan. Undo is available for the current session.

## Model and limitations

The plan is 76 × 38 meters. Each paving grid square is 2 meters. North points up. Time is **local solar time**, which can differ from civil clock time due to longitude, time zones, daylight saving and the equation of time.

The model uses an approximate solar declination and solar hour angle to calculate sun altitude and bearing. Buildings cast a swept rectangular footprint. Trees use a circular canopy projected from the specified height. The ground percentage is estimated with a sampling grid that excludes object footprints. Hourly bars count seats whose center points fall in a projected shadow. The best sampled hour is chosen from daylight hours, with ties favoring the hour nearest the current selection.

This is a conceptual tool. It assumes flat ground, opaque buildings and simplified canopies. It does not model terrain, cloud cover, reflected light, seasonal foliage, or surrounding structures outside the plan. Verify conditions on site before making safety or construction decisions.

## Development

```sh
npm test
```

The project uses plain HTML, CSS and JavaScript. `solar.js` contains the geometry and can be tested independently with Node's built-in test runner. `app.js` handles the interactive plan and local storage. `server.cjs` is a small local development server.

## Deployment

For GitHub Pages, choose **Settings → Pages → Deploy from a branch → main / (root)**. All paths are relative, so the site works under a repository subdirectory.

## License

MIT. See [LICENSE](LICENSE).
