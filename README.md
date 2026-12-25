# Byskilt

There's a whole town hiding behind the sign that welcomes you to Danish towns.

![A town behind the sign](images/og-image.jpg)

See it in action: https://www.druewilding.com/byskilt/

It starts as an ordinary sign by the road, like this one:

![Byskilt Aarhus](images/byskilt-aarhus.jpeg)

It keeps perfectly still, like a sign should. But scroll in and you go through it, into the town.

## How it works

The white panel is a hole, and the black shapes are a real 3D town seen from exactly the right spot, at ground level. The buildings in the pictogram are at the front. Every other house, tree, boat and lamp post is only put down where those buildings hide it from that spot. The ground, the fields and the sea are there too, white on white, and so are a few things too big to hide, like bridges.

More than 100 towns have their own landscape and something they are known for, like Kronborg in Helsingør or the rainbow on ARoS in Aarhus. They are all in [src/places.js](src/places.js), so that is the place to add another, and the landmarks are built in [src/landmarks.js](src/landmarks.js). Any other name gets a landscape of its own, with a hint from its ending: a name ending in -havn is by the sea, and one ending in -skov has fields and woods round it. The same name always builds the same town.

The bikes and the bus all get back to where they started after 72 seconds, and set off at times that keep them apart for the whole lap, so they never crash.

## Things to do

- Scroll, pinch, drag up or press **Enter town** to go in. Zoom all the way out to go back.
- Press the caption at the top to fly to what the town is known for.
- Move the mouse to lean and peek round the buildings on the sign.
- Drag to look around, ride a bike, and change the time of day and the season. It starts as it is in Denmark right now.
- Find the back of the sign.

Space pauses the rotation, and Escape goes back.

## Links

- Another town: https://www.druewilding.com/byskilt/?name=København
- Time and season: add `&time=night` (or `day`, `evening`) and `&season=winter` (or `spring`, `summer`, `autumn`)
- Debug mode, with no limits on the camera: https://www.druewilding.com/byskilt/?debug=true

## Running it

```sh
npm install
npm run dev
```

Then open http://localhost:6683. The port is "BS" in ASCII, for BySkilt.

There is no build step while you work on it: the page runs straight from the source. `npm run build` only copies the site into `dist`, for GitHub Pages.

Before opening a pull request, `npm run lint` and `npm run format` tidy the code. The same checks run on every pull request.

## Releasing

Run **Release please** from the Actions tab, and merge the pull request it opens. That makes the release, which deploys itself.

Made with [three.js](https://threejs.org/) and [klods-css](https://www.druewilding.com/klods/), both loaded from a CDN.
