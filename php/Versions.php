<?php

namespace Roost;

use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Pterodactyl\Services\Extensions\ExtensionRepository;

/** Designs the owner keeps, and how the panel looked at the last times somebody saved. */
final class Versions
{
    /** Named ones, and earlier saves. The oldest save makes room for the next. */
    private const int NAMED = 30;

    private const int SAVES = 15;

    private const int BYTES = 700_000;

    public function __construct(private readonly ExtensionRepository $extensions) {}

    /** @return list<array{id: string, name: ?string, by: string, at: string}> the newest first */
    public function all(): array
    {
        return array_values((array) $this->extensions->settings('roost')->get('versions', []));
    }

    /** @return array{settings: array<string, mixed>, content: array<string, mixed>} */
    public function one(string $id): array
    {
        $found = $this->extensions->settings('roost')->get("version.$id");
        abort_unless(is_array($found), 404);

        return $found;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return list<array<string, mixed>>
     */
    public function add(array $data, string $by): array
    {
        $clean = Validator::make($data, [
            'name' => ['present', 'nullable', 'string', 'max:60'],
            'settings' => ['required', 'array', 'max:400', function (string $at, mixed $settings, \Closure $fail): void {
                foreach (is_array($settings) ? $settings : [] as $key => $value) {
                    if (! self::fits((string) $key, $value)) {
                        $fail("$key does not take this value.");
                    }
                }
            }],
            'content' => ['required', 'array'],
        ])->validate();
        $design = ['settings' => $clean['settings'], 'content' => Content::check($clean['content'])];
        abort_if(strlen((string) json_encode($design)) > self::BYTES, 422, 'This design is too large to keep.');

        $name = trim((string) $clean['name']) ?: null;
        $list = $this->all();
        abort_if($name !== null && count(array_filter($list, fn (array $one): bool => $one['name'] !== null)) >= self::NAMED, 422, self::NAMED.' designs are the most. Delete one first.');
        $id = strtolower((string) Str::ulid());
        $list = [['id' => $id, 'name' => $name, 'by' => $by, 'at' => now()->toISOString()], ...$list];
        $saves = 0;
        $gone = [];
        $list = array_values(array_filter($list, function (array $one) use (&$saves, &$gone): bool {
            $stays = $one['name'] !== null || ++$saves <= self::SAVES;
            if (! $stays) {
                $gone[] = $one['id'];
            }

            return $stays;
        }));
        $settings = $this->extensions->settings('roost');
        $settings->setMany(["version.$id" => $design, 'versions' => $list]);
        foreach ($gone as $old) {
            $settings->forget("version.$old");
        }

        return $list;
    }

    /** @return list<array<string, mixed>> */
    public function rename(string $id, string $name): array
    {
        $list = $this->all();
        $at = array_search($id, array_column($list, 'id'), true);
        abort_if($at === false, 404);
        abort_if($list[$at]['name'] === null && count(array_filter($list, fn (array $one): bool => $one['name'] !== null)) >= self::NAMED, 422, self::NAMED.' designs are the most. Delete one first.');
        $list[$at]['name'] = $name;
        $this->extensions->settings('roost')->set('versions', $list);

        return $list;
    }

    /** @return list<array<string, mixed>> */
    public function drop(string $id): array
    {
        $list = array_values(array_filter($this->all(), fn (array $one): bool => $one['id'] !== $id));
        $settings = $this->extensions->settings('roost');
        $settings->set('versions', $list);
        $settings->forget("version.$id");

        return $list;
    }

    /** Whether a setting of settings.json can have this value. The panel looks again when the design is saved for everybody. */
    private static function fits(string $key, mixed $value): bool
    {
        $one = Look::declared()[$key] ?? null;

        return match ($one['type'] ?? null) {
            'color' => is_string($value) && preg_match('/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iD', $value) === 1,
            'select' => is_string($value) && isset($one['options'][$value]),
            'toggle' => is_bool($value),
            'number' => (is_int($value) || is_float($value)) && $value >= $one['min'] && $value <= $one['max'],
            'text' => $value === null || (is_string($value) && mb_strlen($value) <= ($one['maxLength'] ?? 255)),
            default => false,
        };
    }
}
