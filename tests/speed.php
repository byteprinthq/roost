<?php

// How long the panel needs to check our extension.json, which it does on every request: best of five.
// Run inside a test panel: php speed.php /app/extensions/roost [other directory ...]
require '/app/vendor/autoload.php';
(require '/app/bootstrap/app.php')->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$validator = app(Pterodactyl\Services\Extensions\ExtensionManifestValidator::class);
foreach (array_slice($argv, 1) ?: ['/app/extensions/roost'] as $directory) {
    $best = INF;
    for ($run = 0; $run < 5; $run++) {
        $start = hrtime(true);
        $manifest = $validator->fromDirectory($directory);
        $best = min($best, (hrtime(true) - $start) / 1e6);
    }
    printf("%s %s: %d theme settings, %.1f ms\n", $manifest->id, $manifest->version, count($manifest->theme?->settings ?? []), $best);
}
