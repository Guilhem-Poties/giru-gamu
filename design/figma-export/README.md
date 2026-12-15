# Figma export

Every screen of the app, plus a sheet with every UI component, saved as static
HTML pages (no JavaScript) so they can be imported into Figma as editable
layers: frames, auto-layout-ish groups, real text and vector icons.

- `index.html`: open it in a browser to see everything at a glance.
- `NN-<screen>-mobile.html` (393 px wide) and `NN-<screen>-desktop.html` (1440 px).
- `00-components-*.html`: colors, type, buttons, avatars, cards, options, etc.
- `png/`: a picture of each page, handy as a reference layer.
- `assets/`: the shared stylesheet and fonts.

## Import into Figma

Figma can't open HTML by itself; the free **html.to.design** plugin does the
conversion. Two ways to feed it:

### A. From your computer (Chrome extension)

1. Install the html.to.design plugin in Figma and its Chrome extension.
2. Serve this folder: `npx serve design/figma-export` and open the address it prints
   (or open the `.html` files directly, after allowing the extension to access file
   URLs in Chrome's extension settings).
3. Open a page, click the extension, and capture it. It downloads a file.
4. In Figma, run the plugin and drop that file in.

### B. From a URL

The plugin can also import a public URL. Upload this folder to any static host
(for example drag it into a new Vercel project), then paste each page's URL into
the plugin. Set the plugin's viewport to the width in the file name.

### Tips

- The fonts are Google Fonts that Figma already has: **Grandstander**,
  **M PLUS Rounded 1c** and **Mochiy Pop One**.
- Animations are frozen at their end state; the category cards lose their
  wobble but keep their tilt.
- html.to.design's free plan limits the number of imports per month: start with
  the components page and the screens you want to change.

## Regenerate

After changing the UI, rebuild the export (it starts the app and a local room
server by itself, so room and guest screens are real):

```bash
npm i --no-save playwright && npx playwright install chromium
npm run export:figma            # or: npm run export:figma -- --lang fr
```

The component sheet is also live at `#/design` while `npm run dev` runs.
