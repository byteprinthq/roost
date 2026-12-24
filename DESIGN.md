# The look of Roost

**A server is a world.** The dashboard is the screen of a game where you choose a world. Every server has a landscape
of its own, drawn from its id, so it never looks like another one. When the server is off it is night there. Press
Start and the sun comes up. Nothing else on the page is loud.

1. **Tiles you can press.** Menus, buttons and boxes are keys: a flat face with a lower edge. Pressed and open ones
   lie lower. No gradients, no shine, no shadow under things that do not float.
2. **One frame.** What you are on has a thick frame with a gap around it, with the mouse, the keyboard and on a page.
   Nothing else uses that colour.
3. **Colour says something.** Running, starting and danger have colours of their own, everywhere the same.
4. **Easy on the eyes.** The darkest surface is never black, text is never pure white, big surfaces have little
   colour. `src/palette.ts` mixes every palette and moves a colour until text on it reaches 4.5 to 1.
5. **One typeface** for reading as long as the owner wants no other, Rubik: letters made of rounded squares, with Arabic and Cyrillic. Heavy for names, plain for the rest.
6. **Everything is a colour of the owner.** No view holds a colour. Views use the panel's names (`bg-card`,
   `text-success`) and the pieces of the panel are styled by `data-ui`, so pages of other extensions follow by themselves.
7. **A page belongs to its owner.** Pages are blocks on twelve columns. Handles only show on the block you are on, so the
   page looks the same while it is arranged. On a narrow page small blocks stay beside each other, large ones take the row.
8. **A design is a whole.** It decides colours, menu, headline type, blocks and sign-in together, and each of the 30
   has one idea of its own: a way to arrange things first, a colour second. Headlines may have another typeface. Text only gets one when the owner chooses it.
9. **The studio keeps still.** Loupe wears the saved look and never the draft, so its own controls stay where they are
   whatever somebody does to the panel in the middle. A change to a part is a named detail with a checked value, never CSS.
   Colours of the palette are offered first: they follow when the palette changes.
10. **Few things first.** For a chosen part Loupe shows its words, its colours and its size; everything else is behind
    More. A part is what somebody can see or name, never a box that only holds others.
11. **Nothing jumps.** What is taken away shrinks and fades, and what is beside it glides together. Every movement can be
    stopped halfway, takes less than a quarter of a second, and stays away for people who turned movement off.
12. **A world lives slowly.** Clouds drift, a lamp blinks, a train passes, only in large pictures and the tile you are
    on. Never at night, never out of sight or in a hidden tab, never for people who turned movement off.
