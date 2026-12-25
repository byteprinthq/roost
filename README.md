# Roost

A game look for the whole Pterodactyl v2 panel. Every server is a world of its own, every page is made of tiles, and every colour is yours.

Made by [Zrzur](https://zrzur.com), part of [Byteprint](https://github.com/byteprinthq): extensions and a new look for Pterodactyl v2.

![The servers, each with a landscape of its own](art/page.webp)

- **Designs.** 30 complete ones, one for almost every kind of server: blocks, factories, farming, wasteland, dinosaurs, vikings, zombies, horror, shooters, castles, racing, space, under water, roleplay, voice, bots, websites and more. Each is built in its own way, not only coloured: menu, server list, server page, letters, sign-in. Search by game or mood, see first what fits the servers you have, press one to try it. Your words, pictures, alerts, links and own blocks stay.
- **Arrange.** Move the blocks of the server list and of a server page like the icons on a phone. Pull a corner to change the size, take one away, add your own pictures, texts and buttons. With the keyboard too.
- **Worlds.** Each server gets a landscape that fits its game: 23 kinds, drawn by Roost itself, different for every server, with a little slow life in the large ones. The sun is up while the server runs, rises while it starts, and it is night when it is off. Choose the world for a name or a game yourself, or use your own picture.
- **Tiles.** Servers, menu, numbers and tools are tiles you can walk through with the arrow keys. The chosen server is shown large, with start, stop and restart beside it. Rows are there too.
- **Colours.** Eight palettes made for long evenings, each for the dark and the light look. A mixer that builds a whole palette from three sliders, a button that surprises you, and every single colour on its own, those of the worlds included. It tells you when text gets hard to read.
- **Loupe, the studio.** Open it from Admin, Byteprint. The real panel is in the middle, as a computer, a tablet, a phone, or computer and phone at once, dark or light, on any page. Whatever you change shows there at once, and nowhere else until you save. Undo and redo, discard, save as a file, open a file, back to the start.
- **Every part.** Press anything in Loupe: a button, a title, a tile, a menu entry, a single number, also of any extension. Give it your own words, another icon, other colours, a border, a shape, a place. Pull it, or pull its handles; lines show when it meets what is beside it. With Shift you choose several and change them together. For this one, for all of its kind, for one page, for phones only, for the dark look only, or for when the mouse is on it.
- **Take anything away.** One press on Remove, or the Delete key. What you took away is listed and comes back with one press.
- **Add what is missing.** On every page: a text, a picture, a button, a number of the server, a clock, a line, a space.
- **Servers your way.** Tiles, posters, wide rows, one large with a list, a table you can sort, or short lines. You choose what stands on each and how a number looks: blocks, a bar, a ring, the last minutes, or only words. In folders you make for everybody, or that everybody makes for themselves.
- **Icons.** Any icon of the set, or your own SVG or PNG. Extensions that bring no icon get one that fits their name, and never the same as another one.
- **Type.** Fonts for text, headlines, numbers and the console, their size, weight and spacing, and up to four fonts of your own. The browser only loads the ones you use.
- **Languages.** Roost and Loupe speak English, Arabic, German, French, Spanish, Russian and Simplified Chinese, in the language each person chose in their account. In Arabic everything stands from right to left, and what you moved to the side moves to the other side. Names of designs and fonts stay names.
- **Versions.** Keep up to 30 designs under a name and go back to any of the last 15 saves. Hold B to see the panel as it was before.
- **Menu and layout.** Icons below each other, icons with names, tiles, a list, or on top; left or right; standing free. On a server, in the account and in the admin area it only shows what belongs there. Extensions, themes and the pages they bring open from Byteprint, not from the menu. Pull entries to another place, leave some out, choose their size; your logo; corners, spacing, page width, font, depth and movement.
- **Everything close.** On a server, the pages of its game are tabs behind one entry; the rest lies in groups that fold, with favourites and what you used last on top. One search finds every page, tab and server, also with small mistakes. A way back above every lower page. Makers of extensions say where their page stands: [docs/menu.md](docs/menu.md).
- **Backdrop and sign-in.** Patterns or your own picture; a world or your picture, and the form and your words in nine places: pull them where you want them.
- **Your pictures.** Up to 16 on the panel, for a game, a server or a block of a page.
- **Alerts and links.** For every page, the server list or the sign-in page; from and until a date.
- **Floating windows.** Console, numbers, files, databases, backups, schedules, people and startup, over any page of a server.
- **Keyboard.** Press `?` for the list. `G` and a letter opens a page.
- **Phones.** A bar at the bottom and a full menu.

Other extensions keep all their places. Whatever they build with the parts and colours of the panel takes on the look by itself.

## Every feature in pictures

### A server is a place

The landscape fits the game, the numbers are tiles, and start, stop and restart are always in the same corner.

![A server with its landscape, its numbers and the console](art/server.webp)

### Loupe: try a whole design

Press one of the 30 designs and it is on your real panel at once. Nobody else sees it until you save.

![Loupe with the designs on the left and the real panel beside them](art/loupe.webp)

### Press any part and change it

Words, icon, colours, border, shape and place of a button, a title or a tile, also of an extension.

![Loupe with one button of the panel chosen and its settings on the left](art/parts.webp)

### Colours

Eight palettes, a mixer, and every colour on its own.

![The colours in Loupe](art/colours.webp)

### Worlds

23 landscapes. Roost finds the one for a game by itself, or you make a rule, and change their colours.

![The worlds in Loupe](art/worlds.webp)

### Letters

![Fonts for text, headlines, numbers and the console](art/type.webp)

### Add what is missing

![Pictures, texts, buttons, numbers, a clock, lines and spaces to add](art/add.webp)

### Arrange the page

Hold a block and put it where you like it, or pull its corner.

![The server list while its blocks can be moved](art/arrange.webp)

### The light look

![The servers in the light look](art/light.webp)

### Signing in

![The page for signing in](art/sign-in.webp)

### In Arabic and on a phone

<img src="art/arabic.webp" width="66%" alt="The servers in Arabic, from right to left"> <img src="art/phone.webp" width="26%" alt="The servers on a phone">

Seven languages: English, Arabic, German, French, Spanish, Russian, Chinese. Arabic runs from right to left.

## Install

    byp install https://github.com/byteprinthq/roost
    byp theme roost

You need Pterodactyl v2 and [byp](https://github.com/byteprinthq/byteprint). Without byp: take the `.byp` file from the newest release, rename it to
`.pteroext`, upload it under Admin, Extensions, and choose Roost under Admin, Themes.

`byp undo roost` goes back to before.

## What leaves your panel

Nothing. The fonts, the pictures and the icons come from your own panel.

## Good to know

- Pictures go to the panel as soon as you choose them. Everything else waits for Save.
- An alert with a start date is hidden until then, but people who are signed in could find it in the data of the page. Do not write secrets in alerts.
- Alerts and links for the sign-in page can be read by anybody.
- Your icons and fonts go to the panel as soon as you choose them, too. An SVG is written anew there from a short list of shapes: no scripts, no styles, nothing from outside. A font has to be a whole WOFF2 file, and its licence must allow you to use it on a website.
- The line of the last minutes starts when you open the page. The panel keeps no history of its own.
- Pterodactyl does not know how many players are online, so Roost does not show it.
- One console is open at a time: when it is in a window, the page shows a button to bring it back.

- Loupe shows the panel inside itself. Only pages of your own panel can do that, and only for an administrator. If your web server sends its own `X-Frame-Options` without `frame-ancestors`, that still works: the panel sends the newer header along.
- If you took away something you need, open `/panel/roost`: Loupe itself never uses your changes. Its list of changes can switch each one off.

## Limits

- The panel's page Themes has no settings form for Roost. Everything is changed in Loupe.
- It is new. It was tried in Chrome on the panel 2.0.0 with test servers, not yet on many real panels, not in Safari, and not on a real phone.
- The translations were not read by native speakers. Corrections are welcome.
- Extensions that bring their own strong colours keep them. Loupe can change most of their parts.

## Remove it

    byp remove roost

The panel then shows its own look again. Save your design as a file in Loupe first if you may want it back.

## Build

    byp validate
    byp package

`src/palette.ts` holds every colour. After a change run `node --experimental-strip-types scripts/manifest.mjs`: it writes the settings in `php/settings.json`, `extension.json` and `src/colors.css`, and stops when a palette is hard to read. It also stops when a design in `src/designer/designs.ts` uses a value the panel would refuse. `scripts/check.mjs`, run the same way, goes through thousands of mixed palettes, every world, which world a game gets, and stops when two designs are built alike. Texts stand in English in the code, inside `t('…')`; the other languages are in `resources/lang`. After a change of a text run `scripts/words.mjs`, the same way: it writes the English file and says what is missing in the others. What can be changed about a part stands in `php/details.json`, for the page and for the check on the panel. The look is described in `DESIGN.md`. The settings are not in `theme.settings` of `extension.json` on purpose: the panel checks every entry there on every request, and these made each page wait up to half a second. `php/Look.php` does for them what the panel would.

On a test panel of its own, `tests/speed.php` times that check, `tests/move.sh` updates a panel with all 248 settings changed from 2.3.1 and compares what the browser shows, and `tests/studio.mjs` uses Loupe and tries requests that must be refused.

Some views started from the classic theme of the Pterodactyl panel, see `LICENSE`. The fonts are under the SIL Open Font License, see `src/fonts`: Rubik, Outfit, Montserrat, Space Mono, and the ones listed in `src/type.ts`. Their files are in `src/.fonts`, which the package leaves out because the built ones are in `dist`.

## Made by Zrzur

This is part of [Byteprint](https://github.com/byteprinthq), a volunteer project by [Zrzur](https://zrzur.com), the open-source group chat for friends and communities.
Questions and wishes: the issues here, or the [Zrzur server](https://zrzur.cc/zrzur).

## Licence

[PolyForm Perimeter 1.0.0](LICENSE). Copyright (c) 2026 [Zrzur](https://zrzur.com). In plain words (the licence itself is what counts):

- You may use it for free, also on a panel you earn money with.
- You may read the code, change it for yourself, and send changes back.
- You may not sell it, sell a changed version, or offer something in its place, not even for free.
- The notice with our name stays in every copy.
- Parts that came from others keep their own licence. They are named in the file.

The source is open to read; it is not "open source" in the sense of the Open Source Initiative, because of the third point.
