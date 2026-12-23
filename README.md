# Byskilt

There's a whole town hiding behind the sign that welcomes you to Danish towns.

![A town behind the sign](images/byskilt-card.jpg)

See it in action: https://www.druewilding.com/byskilt/

It starts as an ordinary sign by the road, like this one:

![Byskilt Aarhus](images/byskilt-aarhus.jpeg)

Look closely, though, and somebody might cycle across it. Scroll in and you go through the sign, into the town.

## How it works

The white panel is a hole, and the black shapes are a real 3D town seen from exactly the right spot, at ground level. The buildings in the pictogram are at the front. Every other house, tree, boat and lamp post is only put down where those buildings hide it from that spot. The ground, the fields and the sea are there too, white on white.

Each name always builds the same town.

## Things to do

- Scroll, pinch, drag up or press **Enter town** to go in. Zoom all the way out to go back.
- Move the mouse to lean and peek round the buildings on the sign.
- Drag to look around, ride a bike, and change the time of day and the season. From December to February it starts in winter.
- Find the back of the sign.

Space pauses the rotation, and Escape goes back.

## Links

- Another town: https://www.druewilding.com/byskilt/?name=København
- Time and season: add `&time=night` (or `day`, `evening`) and `&season=winter` (or `summer`)
- Debug mode, with no limits on the camera: https://www.druewilding.com/byskilt/?debug=true

## Running it

There is no build step. Serve the folder and open it:

```sh
python3 -m http.server
```

Made with [three.js](https://threejs.org/) and [klods-css](https://www.druewilding.com/klods/), both loaded from a CDN.
