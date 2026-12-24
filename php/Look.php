<?php

namespace Roost;

use Illuminate\View\View;
use Pterodactyl\Services\Extensions\ExtensionRepository;
use Pterodactyl\Services\Extensions\ExtensionSettingsDefinition;
use Pterodactyl\Services\Themes\ThemeDocument;
use Pterodactyl\Services\Themes\ThemeSetting;
use WeakMap;

/**
 * Colours and layout, listed in settings.json. They are not `theme.settings` of extension.json, because the panel checks
 * each of those on every request. So we do for them what the panel does for its own: the same rows of the database, the
 * same rules, the same escaping, and the same tokens and attributes in the page before anything is painted.
 */
final class Look
{
    /** @var WeakMap<ThemeDocument, ThemeDocument> what the panel's document became, once for all views of a page */
    private WeakMap $painted;

    public function __construct(private readonly ExtensionRepository $extensions)
    {
        $this->painted = new WeakMap;
    }

    /** @return array<string, array<string, mixed>> settings.json, read when somebody first asks */
    public static function declared(): array
    {
        static $declared = null;

        return $declared ??= json_decode((string) file_get_contents(__DIR__.'/settings.json'), true, 8, JSON_THROW_ON_ERROR);
    }

    /** @return array<string, ThemeSetting> */
    private static function settings(): array
    {
        $settings = [];
        foreach (self::declared() as $key => $setting) {
            $settings[$key] = ThemeSetting::fromValidatedData($key, $setting);
        }

        return $settings;
    }

    /** What the panel builds for `theme.settings`: it reads, checks and stores the values of rows named `theme.<key>`. */
    public function definition(): ExtensionSettingsDefinition
    {
        return new ExtensionSettingsDefinition($this->extensions->settings('roost'), array_values(array_map(fn (ThemeSetting $one) => $one->definition(), self::settings())));
    }

    /** Gives a page that renders with Roost its values. Views without the theme's document are left alone. */
    public function paint(View $view): void
    {
        $theme = $view->getData()['theme'] ?? null;
        if (! $theme instanceof ThemeDocument || $theme->safeMode || ! in_array('roost', array_column($theme->chain, 'id'), true)) {
            return;
        }

        $theme = $this->painted[$theme] ??= $this->document($theme);
        $view->with('theme', $theme);
        $view->with('siteConfiguration', array_replace((array) ($view->getData()['siteConfiguration'] ?? []), ['theme' => $theme->bootstrap()]));
    }

    private function document(ThemeDocument $theme): ThemeDocument
    {
        $stored = $this->definition();
        $values = $tokens = $attributes = [];
        foreach (self::settings() as $key => $setting) {
            $value = $setting->value(rescue(fn (): mixed => $stored->get(ThemeSetting::KEY_PREFIX.$key), report: false));
            $values[$key] = $value;
            if ($setting->token !== null && ($token = $setting->tokenValue($value)) !== null) {
                $tokens[$setting->token] = $token;
            }
            if ($setting->attribute !== null && ($attribute = $setting->attributeValue($value)) !== null) {
                $attributes[$setting->attribute] = $attribute;
            }
        }

        // A theme built on Roost that has a setting of the same name keeps its own.
        return new ThemeDocument(...array_replace(get_object_vars($theme), [
            'settings' => array_replace($values, $theme->settings),
            'tokens' => array_replace($tokens, $theme->tokens),
            'attributes' => array_replace($attributes, $theme->attributes),
        ]));
    }
}
