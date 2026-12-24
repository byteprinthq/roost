<?php

// Changes every one of the settings of a panel that still has Roost 2.3.1 (the settings in extension.json), the way the
// panel's own page does it, and keeps a design. Prints what it saved. Run inside a test panel: php fill.php
require '/app/vendor/autoload.php';
(require '/app/bootstrap/app.php')->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$themes = app(Pterodactyl\Services\Themes\ThemeRepository::class);
$manifest = $themes->installed()->get('roost');
$settings = $manifest->theme->settings;
$definition = $themes->settings($manifest);
count($settings) === 248 || exit('This panel does not have the Roost with 248 settings.'.PHP_EOL);

$values = $pictures = [];
foreach ($settings as $key => $one) {
    $seed = crc32($key);
    if ($one->type === 'color') {
        $values[$key] = '#'.substr(md5($key), 0, 6);
    } elseif ($one->type === 'select') {
        $options = array_keys($one->options);
        $values[$key] = $options[(array_search($one->default, $options, true) + 1) % count($options)];
    } elseif ($one->type === 'toggle') {
        $values[$key] = ! $one->default;
    } elseif ($one->type === 'number') {
        $steps = (int) round(($one->max - $one->min) / $one->step);
        $value = round($one->min + ($seed % ($steps + 1)) * $one->step, 4);
        if (abs($value - $one->default) < 1e-6) {
            $value = round(abs($value - $one->max) < 1e-6 ? $one->min : $value + $one->step, 4);
        }
        $values[$key] = $value == (int) $value ? (int) $value : $value;
    } elseif ($one->type === 'text') {
        // What would leave a style or a tag if it were not escaped, and right-to-left words.
        $values[$key] = mb_substr("\"';}</style><script>x</script> مرحبا \\ $key", 0, $one->maxLength);
    } else {
        $pictures[] = $key;
    }
}
Illuminate\Support\Facades\Validator::make($values, $definition->validationRules())->validate();
$definition->update($values);

$files = app(Pterodactyl\Contracts\Extensions\ReplacesExtensionSettingFiles::class);
foreach ($pictures as $at => $key) {
    $path = tempnam('/tmp', 'pic');
    if ($at === 0) {
        file_put_contents($path, '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="40"><rect width="64" height="40" fill="#2a7"/></svg>');
    } else {
        $image = imagecreatetruecolor(64, 40);
        imagefill($image, 0, 0, imagecolorallocate($image, ($at * 41) % 256, ($at * 97) % 256, ($at * 173) % 256));
        imagepng($image, $path);
    }
    $files->replace($definition, $key, new Illuminate\Http\UploadedFile($path, $at === 0 ? 'p.svg' : 'p.png', null, null, true));
}

$plain = array_filter($values, fn (mixed $value): bool => $value !== null);
app(Roost\Versions::class)->add(['name' => 'Before the update', 'settings' => $plain, 'content' => Roost\Content::EMPTY], 'admin');
echo json_encode(['values' => $values, 'pictures' => $pictures]).PHP_EOL;
