<?php

namespace Roost;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/** Alerts, links and icons. What comes in is checked field by field; anything else is dropped. */
final class Content
{
    public const array EMPTY = ['alerts' => [], 'links' => [], 'icons' => [], 'worlds' => [], 'boards' => ['home' => [], 'server' => []], 'order' => [], 'hidden' => [], 'rules' => [], 'words' => [], 'folders' => []];

    /** What the owner fills can stand on every page. What else src/board/blocks.ts knows belongs to one. */
    private const array OWN = ['picture', 'text', 'link', 'clock', 'divider', 'space'];

    private const array BLOCKS = [
        'home' => ['stage', 'servers', 'number', ...self::OWN],
        'server' => ['cpu', 'memory', 'disk', 'uptime', 'traffic', 'address', 'console', 'graphs', 'number', ...self::OWN],
        'inside' => ['page', 'number', ...self::OWN],
        'else' => ['page', ...self::OWN],
    ];

    /** What a number or a clock shows. */
    private const array SHOWS = ['cpu', 'memory', 'disk', 'network', 'uptime', 'servers', 'running', 'time', 'date', 'both'];

    public const string PAGE = '~^[a-z0-9_-]{1,40}(?:/[a-z0-9_-]{1,40}){0,5}$~D';

    /** An uploaded picture by its number, or a web address. Never mail. */
    private const string PICTURE = '~^(?:shot:\d\d|(?!mailto:)(?:https?://[^\s]+|/(?![/\\\\])[^\s]*))$~iD';

    /** One step of a selector: a tag, then names, classes and data attributes. The same as src/rules.ts. */
    private const string PART = '(?:[a-z][a-z0-9-]{0,40})?(?:#[\w-]{1,60}|\.[\w-]{1,60}|\[(?:data-[a-z-]{1,30}|role|type|name)=\'[\w .\/:-]{0,80}\'\]|:nth-of-type\(\d{1,3}\))*';

    private const array INKS = ['foreground', 'muted-foreground', 'background', 'card', 'popover', 'border', 'primary', 'accent', 'success', 'warning', 'destructive', 'transparent'];

    private const string ENTRY = '/^[a-z]+:[A-Za-z0-9._\/-]{1,80}$/D';

    /** An icon of the panel by its name, or an own one by its number. */
    private const string ICON = '/^(?:own:\d\d|[a-z][a-z0-9-]{0,63})$/D';

    /** Web addresses, mail, and pages of this panel. Never javascript: and the like. */
    private const string URL = '~^(?:https?://[^\s]+|mailto:[^\s]+|/(?![/\\\\])[^\s]*)$~iD';

    /**
     * @param  array<string, mixed>  $data
     * @return array{alerts: list<array<string, mixed>>, links: list<array<string, mixed>>, icons: array<string, string>, worlds: list<array<string, mixed>>}
     */
    public static function check(array $data): array
    {
        $blocks = [];
        // Every page can have blocks. Its name becomes part of a rule, so only good ones get one; the others are refused below.
        $pages = array_filter(array_keys(is_array($data['boards'] ?? null) ? $data['boards'] : []), self::page(...));
        foreach ($pages as $page) {
            $kinds = self::BLOCKS[match (true) {
                $page === 'home', $page === 'server' => $page,
                str_starts_with($page, 'server/') => 'inside',
                default => 'else',
            }];
            $blocks += [
                "boards.$page" => ['sometimes', 'array', 'list', 'max:24'],
                "boards.$page.*.id" => ['required', 'string', 'regex:/^[a-z0-9]{4,24}$/D', 'distinct:strict'],
                "boards.$page.*.kind" => ['required', Rule::in($kinds)],
                "boards.$page.*.w" => ['required', 'integer:strict', 'between:2,12'],
                "boards.$page.*.h" => ['required', 'integer:strict', Rule::in([0, ...range(4, 60)])],
                "boards.$page.*.title" => ['nullable', 'string', 'max:80'],
                "boards.$page.*.text" => ['nullable', 'string', 'max:2000'],
                "boards.$page.*.picture" => ['nullable', 'string', 'max:500', 'regex:'.self::PICTURE],
                "boards.$page.*.scene" => ['nullable', Rule::in(self::scenes())],
                "boards.$page.*.url" => ['nullable', 'string', 'max:500', 'regex:'.self::URL],
                "boards.$page.*.icon" => ['nullable', 'string', 'regex:'.self::ICON],
                "boards.$page.*.shows" => ['nullable', Rule::in(self::SHOWS)],
                "boards.$page.*.zone" => ['nullable', 'string', 'max:64', 'timezone:all'],
            ];
        }
        $target = ['required', 'string', 'max:400', 'regex:~^(?=[a-z#.[])'.self::PART.'(?:(?: > | )(?=[a-z#.[])'.self::PART.'){0,24}$~D'];
        $clean = Validator::make($data, $blocks + [
            // Missing in designs from before 2.1.
            'boards' => ['sometimes', 'array', 'max:40'],
            'order' => ['sometimes', 'array:main,server,account,admin'],
            'order.*' => ['array', 'list', 'max:80'],
            'order.*.*' => ['required', 'string', 'regex:/^[A-Za-z0-9._\/-]{1,80}$/D'],
            'hidden' => ['sometimes', 'array', 'list', 'max:80'],
            'hidden.*' => ['required', 'string', 'regex:'.self::ENTRY],
            'alerts' => ['present', 'array', 'list', 'max:20'],
            'alerts.*.id' => ['required', 'string', 'regex:/^[a-z0-9]{4,24}$/D', 'distinct:strict'],
            'alerts.*.kind' => ['required', Rule::in(['info', 'success', 'warning', 'danger'])],
            'alerts.*.title' => ['nullable', 'string', 'max:120'],
            'alerts.*.text' => ['nullable', 'string', 'max:2000'],
            'alerts.*.place' => ['required', Rule::in(['everywhere', 'servers', 'signin'])],
            'alerts.*.closable' => ['required', 'boolean:strict'],
            'alerts.*.from' => ['nullable', 'date_format:Y-m-d\TH:i:s.v\Z'],
            'alerts.*.until' => ['nullable', 'date_format:Y-m-d\TH:i:s.v\Z'],
            'links' => ['present', 'array', 'list', 'max:12'],
            'links.*.label' => ['required', 'string', 'max:40'],
            'links.*.url' => ['required', 'string', 'max:500', 'regex:'.self::URL],
            'links.*.icon' => ['nullable', 'string', 'regex:'.self::ICON],
            'links.*.place' => ['required', Rule::in(['menu', 'top', 'signin'])],
            'icons' => ['present', 'array', 'max:80'],
            'icons.*' => ['required', 'string', 'regex:'.self::ICON],
            // Missing in designs from before 2.2.
            'rules' => ['sometimes', 'array', 'list', 'max:300'],
            'rules.*' => ['array:target,name,where,state,scheme,page,off,set'],
            'rules.*.target' => $target,
            'rules.*.name' => ['nullable', 'string', 'max:80'],
            'rules.*.where' => ['required', Rule::in(['all', 'computer', 'phone'])],
            'rules.*.state' => ['required', Rule::in(['normal', 'hover', 'press', 'open'])],
            'rules.*.scheme' => ['required', Rule::in(['both', 'dark', 'light'])],
            'rules.*.page' => ['nullable', 'string', 'regex:'.self::PAGE],
            'rules.*.off' => ['required', 'boolean:strict'],
            'rules.*.set' => ['required', 'array', function (string $at, mixed $set, \Closure $fail): void {
                foreach (is_array($set) ? $set : [] as $name => $value) {
                    if (! self::fits((string) $name, $value)) {
                        $fail("$at: $name does not take this value.");
                    }
                }
            }],
            // Missing in designs from before 2.3. Own words are text: the page writes them as text and never as HTML.
            'words' => ['sometimes', 'array', 'list', 'max:200'],
            'words.*' => ['array:target,name,page,text'],
            'words.*.target' => $target,
            'words.*.name' => ['nullable', 'string', 'max:80'],
            'words.*.page' => ['nullable', 'string', 'regex:'.self::PAGE],
            'words.*.text' => ['present', 'nullable', 'string', 'max:300'],
            'folders' => ['sometimes', 'array', 'list', 'max:30'],
            'folders.*.id' => ['required', 'string', 'regex:/^[a-z0-9]{4,24}$/D', 'distinct:strict'],
            'folders.*.name' => ['required', 'string', 'max:40'],
            'folders.*.icon' => ['nullable', 'string', 'regex:'.self::ICON],
            'folders.*.match' => ['required', 'string', 'max:300'],
            // Missing in designs from before 2.0.
            'worlds' => ['sometimes', 'array', 'list', 'max:60'],
            'worlds.*.match' => ['required', 'string', 'max:80'],
            'worlds.*.scene' => ['required', Rule::in(self::scenes())],
            'worlds.*.picture' => ['nullable', 'string', 'max:500', 'regex:'.self::PICTURE],
        ])->after(function ($validator) use ($data): void {
            foreach (array_keys(is_array($data['boards'] ?? null) ? $data['boards'] : []) as $page) {
                if (! self::page($page)) {
                    $validator->errors()->add('boards', 'There is no page with this name.');
                }
            }
            foreach (array_keys(is_array($data['icons'] ?? null) ? $data['icons'] : []) as $name) {
                if (preg_match(self::ENTRY, (string) $name) !== 1) {
                    $validator->errors()->add('icons', 'An icon belongs to no menu entry.');
                }
            }
        })->validate();

        $clean = array_replace(self::EMPTY, $clean);
        $clean['boards'] += self::EMPTY['boards'];

        return $clean;
    }

    private static function page(mixed $name): bool
    {
        return is_string($name) && preg_match(self::PAGE, $name) === 1;
    }

    /**
     * The worlds there are. scripts/manifest.mjs writes the list from src/world/draw.ts, so both sides know the same.
     *
     * @return list<string>
     */
    private static function scenes(): array
    {
        static $scenes;

        return $scenes ??= json_decode((string) file_get_contents(__DIR__.'/scenes.json'), true);
    }

    /** Whether a detail of php/details.json can have this value. */
    private static function fits(string $name, mixed $value): bool
    {
        static $details = null;
        $details ??= json_decode((string) file_get_contents(__DIR__.'/details.json'), true);
        $one = $details[$name] ?? null;

        return match ($one['kind'] ?? null) {
            'number' => (is_int($value) || is_float($value)) && $value >= $one['min'] && $value <= $one['max'],
            'toggle' => $value === true,
            'choice' => is_string($value) && isset($one['options'][$value]),
            'picture' => is_string($value) && preg_match('/^(?:shot:\d\d|none)$/D', $value) === 1,
            'icon' => is_string($value) && preg_match(self::ICON, $value) === 1,
            'color' => is_string($value) && (in_array($value, self::INKS, true) || preg_match('/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iD', $value) === 1),
            default => false,
        };
    }

    /**
     * @param  array{alerts: list<array<string, mixed>>, links: list<array<string, mixed>>, icons: array<string, string>, worlds: list<array<string, mixed>>}  $content
     * @return array{0: array<string, mixed>, 1: array<string, mixed>} for people who are signed in, and for the sign-in page
     */
    public static function split(array $content): array
    {
        $guest = fn (array $item): bool => $item['place'] === 'signin';
        $pick = fn (bool $signin): array => [
            'alerts' => array_values(array_filter($content['alerts'], fn (array $item): bool => $guest($item) === $signin)),
            'links' => array_values(array_filter($content['links'], fn (array $item): bool => $guest($item) === $signin)),
            'icons' => $signin ? [] : $content['icons'],
            ...array_map(fn (string $key): array => $signin ? self::EMPTY[$key] : $content[$key], ['worlds' => 'worlds', 'boards' => 'boards', 'order' => 'order', 'hidden' => 'hidden', 'folders' => 'folders']),
            // Somebody at the sign-in page only gets what counts there. Own words for every page may speak of the inside, so they stay there.
            'rules' => $signin
                ? array_values(array_map(fn (array $rule): array => ['name' => ''] + $rule, array_filter($content['rules'], fn (array $rule): bool => ! $rule['off'] && (($rule['page'] ?? null) === null || str_starts_with($rule['page'], 'auth')))))
                : $content['rules'],
            'words' => $signin
                ? array_values(array_map(fn (array $one): array => ['name' => ''] + $one, array_filter($content['words'], fn (array $one): bool => str_starts_with($one['page'] ?? '', 'auth'))))
                : $content['words'],
        ];

        return [$pick(false), $pick(true)];
    }
}
