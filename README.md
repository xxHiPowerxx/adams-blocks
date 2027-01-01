# Adams Blocks

A WordPress plugin of custom Gutenberg blocks for reuse across projects. It currently ships two blocks: **Hero Video**, a full-width hero section with a muted YouTube video background, a fallback image, a color overlay and editable inner content, and **Compare Gallery**, a set of thumbnails that open a lightbox with a before and after slider.

- Current version: 1.2.0
- License: GPL-2.0+

## Requirements

- WordPress with the block editor. The block is registered from `block.json` using the `render` field, which WordPress supports from 6.1, and it declares `apiVersion` 3.
- PHP with namespace and short array syntax support. The plugin does not declare a minimum PHP version in its header.
- No build tools. The editor script is plain JavaScript written against the `wp.*` globals.

This README only lists what the code uses. A tested minimum WordPress or PHP version has not been established.

## Installation

### From a release or tag

1. Download the source zip for the tag you want from the repository's tags or releases page.
2. Rename the extracted folder to `adams-blocks` so the plugin loads from `wp-content/plugins/adams-blocks/`.
3. Activate **Adams Blocks** under Plugins.

### With git

```bash
cd wp-content/plugins
git clone https://github.com/xxHiPowerxx/adams-blocks.git
git -C adams-blocks checkout TAG
```

### As a submodule

```bash
git submodule add -b main https://github.com/xxHiPowerxx/adams-blocks.git wp-content/plugins/adams-blocks
git -C wp-content/plugins/adams-blocks checkout TAG
git add .gitmodules wp-content/plugins/adams-blocks
```

Replace `TAG` with a release tag (see the repository tags). When cloning a project that already uses it as a submodule, run `git submodule update --init --recursive`.

## Hero Video block

Block name: `adams/hero-video` (category: Media). Find it in the inserter by searching "Hero Video", "hero", "video", "youtube", "banner" or "cover".

### Settings

| Panel | Setting | Details |
|---|---|---|
| Video | YouTube URL | The video to play in the background. See the URL formats below. |
| Fallback Image | Select, Replace, Remove | Image shown behind the video and used as the poster while the video loads. Its alt text is stored with the block. |
| Overlay | Color | Color laid over the video. Default `#000000`. |
| Overlay | Opacity (%) | 0 to 100 in steps of 5. Default 40. |
| Layout | Minimum Height | Any CSS length, for example `60vh`, `560px` or `25em`. Default `60vh`. |
| Layout | Vertical Alignment | Top, Center or Bottom. Default Center. |
| Layout | Horizontal Alignment | Left, Center or Right. Default Center. |

The block also supports a custom class name, an HTML anchor, and wide or full alignment. The inner content is an ordinary InnerBlocks area. New blocks start with a heading and a paragraph placeholder, and any blocks can be added.

If the block has neither a recognized YouTube video nor a fallback image, it renders nothing on the front end.

### Supported YouTube URL formats

The 11-character video ID is read from any of these:

- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://www.youtube.com/embed/VIDEO_ID`
- `https://www.youtube.com/shorts/VIDEO_ID`

Playlists and channel URLs are not supported. If the URL does not match, no video is embedded (the fallback image still shows if set).

### Start time

A `t` query parameter sets the start time. Both forms work:

- Plain seconds: `https://youtu.be/VIDEO_ID?t=1246`
- Hours, minutes and seconds: `https://www.youtube.com/watch?v=VIDEO_ID&t=1h20m46s`

The value must be in the query string (`?t=` or `&t=`). A `#t=` fragment is not read.

### How the video plays

- The video is embedded from `www.youtube-nocookie.com`, YouTube's privacy-enhanced domain.
- It plays muted, loops, hides YouTube's own controls, and plays inline. The embed itself is served with autoplay off; the script starts playback, so there is no autoplay without JavaScript. The iframe ignores pointer events, so visitors cannot click into it.
- The video fades in over the fallback image once the iframe has loaded. The fallback image shows first, as a poster.
- The script sends a `playVideo` command to the player and repeats it a few times if the player has not confirmed (the player can still be starting when the iframe loads). Starting playback by command also works in Firefox, which can block autoplay from the embed URL.
- Styles and script are loaded only on pages where the block is rendered.

### Accessibility

**Play / pause button.** When a background video is present and has loaded, a round, transparent button appears in the top right corner of the block (the video's corner on mobile). It is a real `button`, reachable by keyboard, activated with Enter or Space, and comes before the block's inner content in tab order. It has no fill: a white icon and ring with a soft dark shadow so it reads over light and dark frames. It has a visible focus ring (white ring with a dark halo) and its accessible name changes with the state: "Pause background video" or "Play background video". The names are translatable (text domain `adams-blocks`). The button follows the player: if the player pauses or plays on its own, the name updates.

**Fading controls.** The button is fully visible on load. While the video plays, it fades to a low opacity (25%, never fully transparent) after 5 seconds without interaction. It returns to full visibility on pointer movement over the block, hover, keyboard focus or touch, and the 5 second timer starts again afterward. It stays fully visible while the video is paused, and while it is hovered or focused (a faded focus ring would not be visible). Under reduced motion the change is instant, with no fade transition. If the page's script does not run, the button is not shown at all.

**Reduced motion.** If the visitor's system asks for reduced motion (`prefers-reduced-motion: reduce`), the video does not autoplay and is not shown. The fallback image is shown instead, or the block's dark background if no fallback image is set. The fade animation is removed. The play button is available, and if the visitor presses it the video plays and stays under their control. If the preference changes while the page is open, the block follows it: turning reduced motion on pauses and hides the video, and turning it off resumes autoplay unless the visitor paused it themselves.

**Multiple blocks.** Each block has its own button and state, so several hero blocks on one page work independently.

**Cookie and consent plugins.** The script never creates the iframe. It only controls an iframe that already has a `src`. If a consent plugin removes or blocks the iframe, no button is shown. The button is revealed only after the iframe has actually loaded.

**Other behavior.** The background area, including the fallback image, is hidden from assistive technology as decoration. Put meaningful text in the inner blocks.

### Known accessibility limits

- **Text contrast is up to the author.** Text over a video, an image or the overlay changes frame to frame, so the plugin cannot guarantee a contrast ratio. Use a high overlay opacity and test the text against the brightest frames. On mobile the text sits on the block's dark background (`#1a1a2e`), so use a light text color there.
- **The faded button does not meet 3:1 contrast.** At 25% opacity the icon and ring fall below the 3:1 non-text contrast ratio (WCAG 1.4.11) over most frames. This is a deliberate tradeoff for an unobtrusive hero: the button is fully visible at load, whenever the video is paused, and on any pointer, touch, hover or focus. A visitor who has not interacted yet may not notice it until they move the pointer or touch the block. The white-on-shadow styling also depends on the frame behind it, so contrast over very light frames is lower than with a solid fill.
- **The fallback image's alt text is not announced.** The image is treated as decorative.
- **Without JavaScript the video does not play.** The embed is served with autoplay off and the iframe stays hidden until the script runs, so visitors without JavaScript see the fallback image (or the block's dark background) and no button. They never get a video they cannot pause.
- **Autoplay is not guaranteed.** Browsers can refuse autoplay. If playback does not start, the button shows the "pause" name until the player reports a state, then corrects itself.
- **Player state depends on YouTube's embed messages.** If YouTube changes that interface, the button still starts and stops the video but may not follow changes the player makes on its own.
- **The button is a fixed overlay corner.** It can sit on top of inner content placed in the top right corner of the block.

### Mobile behavior

At 48em (768px) wide and below, the video stops acting as a background. It is shown inline at a 16:9 ratio above the content, the fallback image sits underneath as a poster until the video loads, the play / pause button sits in the corner of the video, the overlay is hidden, the minimum height setting is ignored, and the inner content gets 1.5em of padding.

## Compare Gallery block

Block names: `adams/compare-gallery` (the gallery) and `adams/compare-gallery-item` (one thumbnail, only insertable inside a gallery). Category: Media. Find it in the inserter by searching "Compare gallery", "gallery", "compare", "before", "after" or "lightbox".

A gallery is an optional heading and a list of thumbnails. Selecting a thumbnail opens a lightbox (a native `dialog` element, no library) with tabs for **Compare**, **Before**, **After** and **Phone**. Every picture in the lightbox is loaded only when its tab is first shown, so the page itself downloads the thumbnails and nothing else.

### The three tiers

Choose the tier with the **Tile size** setting, or by picking a variation in the inserter.

| Tier | Tile size | Default heading | Default badge | Lightbox |
|---|---|---|---|---|
| Featured | Large tiles (about 20rem minimum) | Featured | Before / After | Compare slider and tabs |
| Grid | Small tiles (about 12rem minimum) | More pages | Before / After | Compare slider and tabs |
| Added | Medium tiles (about 14rem minimum), no before picture | Added | New | One picture, no tabs |

The heading is optional (leave it empty for none) and can be an H2, H3 or H4. The badge text on each thumbnail is a setting on the gallery; leave it empty for no badge. A gallery with no usable items renders nothing.

### Item fields

| Field | Used for | Required |
|---|---|---|
| Title | Caption under the thumbnail, the lightbox heading, and the source of the accessible names of the pictures | No, but recommended |
| Alt text of the thumbnail | The thumbnail's alt text. Also the After picture's alt text in the lightbox | Recommended |
| Thumbnail | The tile image | Yes. An item without one renders nothing |
| Picture in the lightbox | The single picture of an Added item (the thumbnail is used if it is empty) | Added tier |
| Before, compare crop and After, compare crop | The two pictures of the Compare slider | Compare tabs need both |
| Before, full page and After, full page | The Before and After tabs. Without them the compare crops are shown | No |
| Phone before and after, compare crop | A second slider on the Phone tab | No |
| Phone before and after, full | Side by side full pictures on the Phone tab | No |

If a Featured or Grid item does not have both compare crops, it is shown as a single picture instead of a broken slider. The Before and After tabs appear when that picture exists. The Phone tab appears only when a phone picture is set (both compare crops for the slider, or at least one full picture).

### Image sizes that work well

These are the sizes the editor suggests. Other sizes work, because the slider takes its shape from the Before picture, but the two compare crops must have the same size so the halves line up.

- Thumbnail: 1200 x 750 (8:5).
- Compare crops, before and after: 1280 x 720 (16:9), identical dimensions.
- Full page pictures: 1280 pixels wide, any height. They scroll inside the lightbox.
- Added item picture: 1280 pixels wide.
- Phone pictures: 390 pixels wide for full pictures. Phone compare crops should share one size.

Width and height are read from the media library so the layout does not jump while pictures load.

WordPress shrinks an uploaded image that is taller or wider than 2560 pixels (it keeps the original file but serves a scaled copy). That blurs very tall screenshots, for example a full page capture shown at phone width. To keep the full size, slice the screenshot into shorter pictures, or turn the limit off before uploading, for example in a plugin or theme:

```php
add_filter( 'big_image_size_threshold', '__return_false' );
```

The filter only affects uploads made while it is active, so it can be added for one import and removed afterwards. Give every picture a real alt text on the item; the lightbox labels come from the title.

### Tabs, keyboard and touch

- A tile is a real button: Enter or Space opens the lightbox. The lightbox is a modal dialog, so focus stays inside it, the page behind it does not scroll, and the dialog has an accessible name from the item title. Focus starts on the Close button.
- **Escape**, the Close button or a click on the backdrop closes it, and focus returns to the tile that opened it.
- The tabs are a tablist. Left and right arrow keys move between tabs (wrapping) and select the tab. Each tab builds its own picture the first time it is shown, and switching back to an earlier tab shows it again without reloading.
- With more than one item, the Previous and Next buttons step through the items of that gallery (wrapping), and the counter reads "2 of 5". Left and right arrows on anything that is not a tab or the slider do the same. Moving to another item starts on its Compare tab.
- The slider is a native range input laid over the pictures, so it works with a mouse drag, a touch drag (vertical scrolling still works), and the keyboard: arrow keys move it by one percent, Page Up and Page Down by ten, Home and End jump to the ends. Its value is announced as "N percent before".
- On screens 40rem wide or narrower the lightbox fills the screen and the Previous and Next buttons move to the bottom corners.

### Reduced motion

The lightbox fades in only when the visitor has not asked for reduced motion (`prefers-reduced-motion: no-preference`). The slider itself has no animation. A script can read the preference with `window.adamsCompareLightbox.reducedMotion()`.

### CSS variables a theme can set

Every colour comes from a custom property with a fallback, so the block looks right with no theme setup. Set them on `:root` or `body`, not on a wrapper: the lightbox is appended to `body`, outside the gallery.

| Variable | Fallback | Used for |
|---|---|---|
| `--gold` | `#d4a72c` | Accent: badge fill, slider handle and divider, selected tab underline, hover state of buttons |
| `--on-gold` | `#333` | Text and icons on the accent |
| `--ink` | `#333` | Text |
| `--ink-muted` | `#595959` | Secondary text: counter, unselected tabs, labels |
| `--hairline` | `#d4d4d4` | Borders inside the lightbox and the empty thumbnail background |
| `--control-border` | `#858585` | Border of a thumbnail |
| `--gold-text` | `#7a5c00` | Focus outlines |
| `--wf-page` | `#fff` | Background of the lightbox |
| `--radius-xs` | `0.125rem` | Corner radius of thumbnails, badges and tabs |
| `--radius-md` | `0.5rem` | Corner radius of the lightbox |

The fallbacks are a light scheme. On a dark theme, set `--ink`, `--ink-muted`, `--hairline`, `--wf-page` and `--control-border` so the text on the page and the lightbox stay readable.

### Open the lightbox from another script

The same script exposes `window.adamsCompareLightbox.open( items, index, openerElement )`. `index` is the item to show first and `openerElement` is the element that gets focus back when the lightbox closes.

An item is:

```js
{
	kind: 'compare',            // or 'added'
	title: 'Page name',
	alt: 'After picture alt text',
	compare: { before: pic, after: pic },
	full:    { before: pic, after: pic },   // optional
	phone: {                                // optional
		compare: { before: pic, after: pic },
		full:    { before: pic, after: pic }
	},
	image: pic                              // the single picture of an 'added' item
}
```

A picture is `{ src, w, h }`. Enqueue the `adams-compare-gallery-view` script and the `adams-compare-gallery` style, or call `AdamsBlocks\Compare_Gallery::enqueue_lightbox()` from PHP on or after the `init` hook, which is when the handles are registered.

### If another plugin registers the same block

The blocks register on `init`. If `adams/compare-gallery` or `adams/compare-gallery-item` is already registered by something else, this plugin skips both and does not register its assets, so the blocks are never registered twice.

## Developer notes

- No build step, no npm, no Composer. Edit the files and reload.
- Hero Video registers on `init` from `blocks/hero-video/block.json`. Compare Gallery registers its asset handles and both blocks on `init` from `blocks/compare-gallery/register.php`; both are started once from the plugin bootstrap on `plugins_loaded`.
- Asset URLs get a cache-busting version made from the plugin version plus the file's modified time.
- Text domain: `adams-blocks`.

```
adams-blocks/
  adams-blocks.php                  Plugin header, constants, bootstrap
  includes/
    class-hero-video-block.php      Registers the Hero Video block
  utilities/
    class-assets.php                Cache-busting version helper
  blocks/compare-gallery/
    register.php                    Asset handles and block registration
    block.json                      Gallery metadata and attributes
    render.php                      Gallery render
    item/block.json                 Item metadata and attributes
    item/render.php                 Item (thumbnail) render
    view.js                         Lightbox (plain JS)
    style.css                       Front-end styles
    editor.js, editor.css           Editor UI (plain JS, no build)
  blocks/hero-video/
    block.json                      Block metadata and attributes
    render.php                      Server-side render
    editor.js                       Editor UI (plain JS, no build)
    editor.asset.php                Editor script dependencies
    editor.css                      Editor styles
  public/
    css/hero-video.css              Front-end styles
    js/hero-video.js                Front-end script
```

PHP code in the plugin is in the `AdamsBlocks` namespace and uses the `ADAMS_BLOCKS_` constant prefix.

## License

GPL-2.0+. See http://www.gnu.org/licenses/gpl-2.0.txt.
