# VRoid renders for Lemari Eli

How the VRoid dresses, shoes and neck accessories in `/mini-games/lemari` are
made. Background and the colour rules: `docs/lemari-eli.md` (**VRoid
renders**).

The VRoid files (`.vrm`, `.blend`, textures) are never put in this repo:
pixiv's preset items may be used in our own work, not shared as raw files.
They stay with the admin; point `VROID_DIR` at them. That folder has one folder
per set, `wsNN/wsNN_outfit[_<colour>].blend`, with `wsNN.vrm` beside it, and
`aksesoris_leher/nkNN/nkNN_outfit[_<colour>].blend` with `base.vrm`.

Needs Blender 5 with the VRM add-on (`BLENDER`, default the macOS app) and
`npm install` (for sharp).

| File | What it does |
|---|---|
| `fit.py` | Blender: renders a `.blend` straight from the front onto the base's canvas, posed like Eli (neck at x 583, y 385, 875 px per metre; the pose `pass.sh` uses is in its `POSE`). Options are listed at the top. |
| `pass.sh` | One set: the whole garment and the sleeves on their own (split off by arm weights) from the front, shoes from 30° above with the VRoid body as a holdout. `HIDE` and `BEHIND` as in the file. |
| `compose.cjs` | Turns one set's renders into the dress and shoes layers (see the doc). |
| `dresses.cjs` | Every colour of every set: `render`, `compose`, `install`. The per-set choices (parts left out, legwear colours) are in its `SETS`. |
| `tops.cjs` | Tops: a set without its skirt, in several colours: `render`, `install`. |
| `lebar-sepatu.cjs` | After `install`: widens the shoes until Eli's feet, wider than the VRoid body's, no longer show beside them. |
| `neck.cjs` | The neck accessories: `render`, `install`. |
| `inspect.py` | Lists a `.blend`'s parts with their sizes, to see which part is what. |

```bash
VROID_DIR=/path/to/template_outfits node scripts/lemari-vroid/dresses.cjs render ws10
node scripts/lemari-vroid/dresses.cjs compose ws10    # writes <tag>_overlay.png previews in WORK
node scripts/lemari-vroid/dresses.cjs install ws10
node scripts/lemari-vroid/serpihan.cjs                # ws32 only: skirt scraps outside her wrists
node scripts/lemari-neck.mjs                          # Eli's neck in front of the collar's back
npm run build-lemari
```

`WORK` (default `<tmp>/lemari-vroid/...`) holds the renders, the layers and
an `_overlay.png` of each colour on Eli for checking. Then add the items to
`LEMARI_ITEMS` with their `colorways` list.
