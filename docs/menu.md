# Where a page stands in Roost's menu

On a server, everything for its game stands behind one entry with the name of the game. Its pages are tabs above the content, always in the
same order: Overview, Settings, Players, Worlds or Saves, Mods or Plugins, Version, Server list, Network, More. Everything else lies in a few
groups that fold. The addresses of the pages do not change.

## Say it yourself

Write the place as the group of your entry in `extension.json`:

```json
"nav": { "label": "Skins", "icon": "shirt", "group": "Game / Players" }
```

| `group` | Where the page stands |
|---|---|
| `Game / Overview`, `Game / Settings`, `Game / Players`, `Game / Worlds`, `Game / Saves`, `Game / Mods`, `Game / Plugins`, `Game / Version`, `Game / Server list`, `Game / Network` | a tab of the game |
| `Game` | a tab of the game, at the end |
| `Server`, `Files and backups`, `Plans and alerts`, `Network`, `People`, `Help`, `More` | that group in the menu of a server |
| `Servers`, `Machines`, `Games`, `People`, `Panel`, `More` | that group in the admin area |
| any other word | a group of its own with this name |

Capital letters do not count. The panel's own look shows the same word as a hint on the entry.

## Tools of a game with tabs of their own

Roost puts their tabs into its row, so there is one row and not two. For that each tab needs an address, `#part=mods`, the page follows it when it
changes, and its own row carries `data-game-parts`: Roost hides it and shows it to nobody twice. Which tabs there are, with their names, places and
rights, stands in `src/menu/tools.ts`.

No two tabs of a row have the same name, in any language. Where the tools of a game do what a page for all games does too, the tools keep the name:

| Page | Beside the tools |
|---|---|
| Players | ARK, Rust, FiveM, Project Zomboid, Terraria: "Who was here", it also remembers people who left. Palworld: not in the row, the tools do that too. Satisfactory: Players does not know the game |
| Saves | Terraria, Palworld, Satisfactory: "Wipes and copies". ARK, Rust, Project Zomboid: not in the row, Saves itself sends people to the tools. FiveM has no saves. Minecraft: not in the row beside Worlds |
| Market | "Market" where the tools have Mods or Plugins, else "Mods" or "Plugins" |
| Config | "Settings files" where the tools have Settings, else "Settings" |

What is not in the row keeps its address, and the search finds it. `scripts/check-ways.mjs` compares the names of all games in all languages.

## Who decides

The first one that says something wins:

1. the owner in the extension Plans, for this server
2. the order, icons and hidden entries the owner chose in Loupe. An order made by hand gives one list, unless the owner chose "Always in groups"
3. `group` in your `extension.json`
4. Roost's own table for the extensions of Byteprint, `src/menu/places.ts`
5. the words in the name of the page. A page nobody can place stands under More, never nowhere

A game with only one page has no tabs: the page is an entry with its own name. A menu with up to twelve entries is one list.

## So that your page opens at once

Register it as `screens.register('main', () => import('./Page'))`. Roost then loads the file of the page while the pointer is still on a link
to it. A page with steps should keep each step in the address (`?tab=…`, a new entry in the history), so the browser's back button goes one
step back and the search can lead there. A page below another (`path/$one`) gets "Back to …" above it from Roost.
