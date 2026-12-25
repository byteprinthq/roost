import type { Scene } from './draw';
import { hash } from './draw';

/** Words that tell which game a server runs. They are looked for as whole words, in this order. */
const games: readonly (readonly [Scene, string])[] = [
    ['avenue', 'sinusbot lavalink musicbot ts3audiobot'],
    ['signal', 'teamspeak ts3server ts mumble murmur discord'],
    ['route', 'ets eurotrucks ats truck trucks truckersmp amtrucks'],
    ['circuit', 'assetto acserver trackmania maniaplanet beammp beamng rfactor wreckfest racing kart'],
    ['farm', 'farming fs22 fs25 stardew'],
    ['reef', 'barotrauma subnautica nitrox sunkenland'],
    ['orbit', 'space starbound astroneer avorion empyrion eco stationeers starmade'],
    ['works', 'factorio satisfactory mindustry foundry openttd'],
    ['cavern', 'terraria tshock tmodloader corekeeper keeper'],
    ['tinker', 'garrysmod gmod garrys garry brickadia scrapmechanic sandbox'],
    ['deadtown', 'zomboid dayz days unturned l4d left4dead nmrih killingfloor killing'],
    ['haunt', 'starve phasmophobia devour scp lethal'],
    ['isle', 'ark shooter arkascended isle raft'],
    ['meadow', 'palworld pal palserver creatures'],
    ['jungle', 'forest sonsoftheforest soulmask titans'],
    ['wastes', 'rust rustdedicated fallout stalker scum hurtworld redm vorp'],
    ['keep', 'mordhau chivalry vrising rising bannerlord feudal'],
    ['fjord', 'valheim conan enshrouded skyrim skymp'],
    ['outpost', 'csgo cs counter counterstrike insurgency arma squad fortress tf dods quake xonotic openarena pavlov payday'],
    ['city', 'gta fivem fxserver qbcore esx ragemp altv samp mta'],
    ['skyland', 'hytale skyblock oneblock'],
    ['blocks', 'minecraft bedrock paper spigot bukkit purpur forge neoforge fabric sponge vanilla bungeecord velocity waterfall vintagestory luanti minetest'],
];
/** Words that say little. They count when nothing else was found. */
const hints: typeof games = [
    ['outpost', 'srcds source'],
    ['blocks', 'java'],
    ['harbour', 'nginx caddy apache php database redis mongodb mongo mariadb mysql postgres postgresql web website s3 minio'],
    ['signal', 'python node nodejs npm bun deno golang dotnet voice bot'],
];

/** The words of a text, "ShooterGameServer" and "teamspeak3" taken apart as well as whole. */
export const words = (text: string) => new Set(`${text} ${text.replace(/([a-z])([A-Z])/g, '$1 $2')}`.toLowerCase().split(/[^a-z0-9]+/).flatMap((word) => [word, word.replace(/\d+$/, '')]));

/** Finds the world for the words a server is described with, or null when nobody can tell. */
export function guess(texts: readonly (string | null | undefined)[]): Scene | null {
    const found = texts.map((text) => words(text ?? ''));
    for (const list of [games, hints])
        for (const text of found) {
            const game = list.find(([, names]) => names.split(' ').some((name) => text.has(name)));
            if (game) return game[0];
        }
    return null;
}

/** A server nobody can place gets one of these by its id, always the same. */
const quiet = ['blocks', 'fjord', 'wastes', 'city', 'jungle', 'orbit', 'cavern', 'works', 'signal', 'circuit'] as const satisfies readonly Scene[];
export const anyOf = (id: string): Scene => quiet[hash(id) % quiet.length];
