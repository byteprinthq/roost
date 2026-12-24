<?php

namespace Roost;

use DOMDocument;
use DOMElement;
use DOMNode;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use Pterodactyl\Services\Extensions\ExtensionRepository;
use Pterodactyl\Services\Extensions\ExtensionSettingFiles;

/** Icons and fonts of the owner. Each has a number; the design only ever names the number. */
final class Files
{
    public const array EMPTY = ['icon' => [], 'font' => []];

    /** How many, how large in KB, and which kinds of files. */
    private const array KINDS = [
        'icon' => [60, 512, ['image/svg+xml', 'image/png', 'image/webp', 'image/gif', 'image/jpeg', 'image/avif']],
        'font' => [4, 2048, ['font/woff2']],
    ];

    /** Everything a drawing needs. What is not here is left out of it. */
    private const array ELEMENTS = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'clippath', 'mask', 'lineargradient', 'radialgradient', 'stop', 'use', 'symbol', 'title'];

    private const array ATTRIBUTES = [
        'id', 'viewbox', 'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'd', 'points', 'transform', 'offset', 'preserveaspectratio',
        'gradientunits', 'gradienttransform', 'spreadmethod', 'clippathunits', 'maskunits', 'maskcontentunits', 'pathlength',
        'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'clip-path', 'mask', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity',
        'opacity', 'color', 'stop-color', 'stop-opacity', 'vector-effect', 'display', 'visibility',
    ];

    public function __construct(private readonly ExtensionRepository $extensions, private readonly ExtensionSettingFiles $files) {}

    /** @return array{icon: array<string, array<string, mixed>>, font: array<string, array<string, mixed>>} */
    public function all(): array
    {
        return array_replace(self::EMPTY, (array) $this->extensions->settings('roost')->get('files', self::EMPTY));
    }

    /** @return array{0: string, 1: array<string, array<string, mixed>>} the number it got, and all files */
    public function add(string $kind, UploadedFile $upload): array
    {
        [$most, $kilobytes, $types] = self::KINDS[$kind];
        $all = $this->all();
        $number = collect(range(1, $most))->map(fn (int $one): string => sprintf('%02d', $one))->first(fn (string $one): bool => ! isset($all[$kind][$one]));
        if ($number === null) {
            self::refuse("All $most places are taken. Delete one first.");
        }
        $name = self::name($upload->getClientOriginalName());
        $bytes = $upload->isValid() ? $upload->getContent() : '';
        if (strlen($bytes) > $kilobytes * 1024) {
            self::refuse("The file is larger than $kilobytes KB.");
        }
        $drawing = $kind === 'icon' && preg_match('/<svg[\s>]/i', substr($bytes, 0, 4096)) === 1;
        $flexible = $kind === 'font' && self::checkFont($bytes);
        if ($drawing) {
            $upload = self::file(self::cleanDrawing($bytes));
        }
        // The panel looks at the content again, gives it a name nobody chose, and deletes it together with Roost.
        $stored = $this->files->store('roost', $upload, $types, $kilobytes);
        $all[$kind][$number] = [
            'url' => ExtensionSettingFiles::url('roost', $stored),
            'name' => $name ?: ($kind === 'font' ? 'Font' : 'Icon').' '.(int) $number,
            // A drawing takes the colour of the words beside it, a photo keeps its own.
            ...($kind === 'icon' ? ['paint' => $drawing] : ['flexible' => $flexible]),
        ];
        $this->keep($all);

        return [$number, $all];
    }

    /** @return array<string, array<string, mixed>> */
    public function paint(string $number, bool $paint): array
    {
        $all = $this->all();
        abort_unless(isset($all['icon'][$number]), 404);
        $all['icon'][$number]['paint'] = $paint;
        $this->keep($all);

        return $all;
    }

    /** @return array<string, array<string, mixed>> */
    public function drop(string $kind, string $number): array
    {
        $all = $this->all();
        if (isset($all[$kind][$number])) {
            $this->files->delete('roost', basename($all[$kind][$number]['url']));
            unset($all[$kind][$number]);
            $this->keep($all);
        }

        return $all;
    }

    /** @param  array<string, array<string, mixed>>  $all */
    private function keep(array $all): void
    {
        $this->extensions->settings('roost')->set('files', $all);
    }

    private static function name(string $file): string
    {
        return trim(mb_substr((string) preg_replace('/[^\p{L}\p{N} ._-]+/u', ' ', pathinfo($file, PATHINFO_FILENAME)), 0, 40));
    }

    /** Head and list of tables of a WOFF2 file have to agree. The browser checks the rest again. Tells whether it holds every weight. */
    private static function checkFont(string $bytes): bool
    {
        $head = strlen($bytes) > 48 ? unpack('a4sign/Nflavor/Nlength/ntables/nreserved/Nsize', $bytes) : false;
        $good = $head !== false && $head['sign'] === 'wOF2' && in_array($head['flavor'], [0x00010000, 0x4F54544F], true)
            && $head['length'] === strlen($bytes) && $head['tables'] >= 6 && $head['tables'] <= 60 && $head['reserved'] === 0 && $head['size'] <= 30 * 1024 * 1024;
        $at = 48;
        $tables = [];
        $number = function () use ($bytes, &$at, &$good): int {
            for ($value = 0, $i = 0; $i < 5; $i++) {
                $byte = ord($bytes[$at++] ?? "\x80");
                $value = $value << 7 | $byte & 0x7F;
                if ($byte < 0x80) {
                    return $value;
                }
            }
            $good = false;

            return 0;
        };
        for ($i = 0; $good && $i < $head['tables']; $i++) {
            $flags = ord($bytes[$at++] ?? "\xFF");
            $known = $flags & 0x3F;
            if ($known === 63) {
                $at += 4;
            }
            $tables[] = $known;
            $number();
            // Outlines are packed again unless they say otherwise, everything else only when it says so.
            if (in_array($known, [10, 11], true) ? $flags >> 6 !== 3 : $flags >> 6 !== 0) {
                $number();
            }
        }
        // Letters by their code, the head, the names, and outlines of one kind or the other.
        if (! $good || $at > strlen($bytes) || array_diff([0, 1, 2, 3, 4], $tables) !== [] || array_intersect([10, 13], $tables) === [] && ! in_array(63, $tables, true)) {
            self::refuse('This is not a whole WOFF2 font.');
        }

        return in_array(47, $tables, true);
    }

    /** Only shapes and their colours stay. Scripts, styles, links, text of other languages and everything from outside go. */
    public static function cleanDrawing(string $bytes): string
    {
        if (preg_match('/<!DOCTYPE|<!ENTITY/i', $bytes) === 1) {
            $bytes = (string) preg_replace('/<!DOCTYPE[^>\[]*>/i', '', $bytes);
            if (preg_match('/<!DOCTYPE|<!ENTITY/i', $bytes) === 1) {
                self::refuse('This drawing brings definitions of its own. Save it as plain SVG.');
            }
        }
        $before = libxml_use_internal_errors(true);
        $from = new DOMDocument;
        $loaded = @$from->loadXML($bytes, LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($before);
        $root = $loaded ? $from->documentElement : null;
        if (! $root instanceof DOMElement || strtolower((string) $root->localName) !== 'svg') {
            self::refuse('This is not a drawing the panel can read.');
        }
        $to = new DOMDocument('1.0', 'UTF-8');
        $count = 0;
        $copy = self::copy($root, $to, $count);
        if ($copy === null || $count < 2) {
            self::refuse('Nothing is left of this drawing without scripts, styles and links.');
        }
        if (! $copy->hasAttribute('viewBox') && is_numeric($copy->getAttribute('width')) && is_numeric($copy->getAttribute('height'))) {
            $copy->setAttribute('viewBox', '0 0 '.$copy->getAttribute('width').' '.$copy->getAttribute('height'));
        }
        $to->appendChild($copy);

        return (string) $to->saveXML($to->documentElement);
    }

    private static function copy(DOMNode $node, DOMDocument $to, int &$count): ?DOMElement
    {
        if (! $node instanceof DOMElement || ! in_array(strtolower((string) $node->localName), self::ELEMENTS, true)) {
            return null;
        }
        if (! in_array($node->namespaceURI, [null, 'http://www.w3.org/2000/svg'], true)) {
            return null;
        }
        if (++$count > 5000) {
            self::refuse('This drawing has too many pieces.');
        }
        $copy = $to->createElementNS('http://www.w3.org/2000/svg', (string) $node->localName);
        $values = [];
        // Colours are often written as a style. As plain attributes they can stay.
        foreach (explode(';', $node->getAttribute('style')) as $part) {
            [$name, $value] = [...explode(':', $part, 2), ''];
            $values[trim($name)] = trim($value);
        }
        foreach ($node->attributes as $attribute) {
            if ($attribute->localName === 'href' && $attribute->value !== '') {
                $values += ['href' => $attribute->value];
            } elseif ($attribute->namespaceURI === null) {
                $values += [$attribute->name => $attribute->value];
            }
        }
        foreach ($values as $name => $value) {
            if ($name === 'href' ? preg_match('/^#[\w.:-]{1,80}$/D', $value) === 1 : self::keeps((string) $name, $value)) {
                $copy->setAttribute($name, $value);
            }
        }
        if (strtolower($copy->localName) === 'title') {
            $copy->appendChild($to->createTextNode(mb_substr($node->textContent, 0, 80)));

            return $copy;
        }
        foreach ($node->childNodes as $child) {
            $inside = self::copy($child, $to, $count);
            if ($inside !== null) {
                $copy->appendChild($inside);
            }
        }

        return $copy;
    }

    private static function keeps(string $name, string $value): bool
    {
        if (! in_array(strtolower($name), self::ATTRIBUTES, true) || preg_match('/[<>&\\\\"\']/', $value) === 1) {
            return false;
        }

        // The only address a drawing may name is a piece of itself.
        return preg_match('/url|:|\/\//i', $value) !== 1 || preg_match('/^url\(#[\w.-]{1,80}\)$/D', $value) === 1;
    }

    private static function file(string $bytes): UploadedFile
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'roost');
        file_put_contents($path, $bytes);
        register_shutdown_function(static fn (): bool => ! is_file($path) || unlink($path));

        return new UploadedFile($path, 'drawing.svg', null, null, true);
    }

    private static function refuse(string $why): never
    {
        throw ValidationException::withMessages(['file' => $why]);
    }
}
