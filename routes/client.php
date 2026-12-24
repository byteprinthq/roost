<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Pterodactyl\Models\Server;
use Pterodactyl\Services\Extensions\ExtensionRepository;

// /api/client/extensions/roost/folders: how somebody sorts their own list of servers. Everybody only ever sees and changes their own.
Route::get('/folders', fn (Request $request, ExtensionRepository $extensions) => ['folders' => $extensions->settings('roost')->forUser($request->user())->get('folders', [])])->name('folders');
Route::put('/folders', function (Request $request, ExtensionRepository $extensions) {
    ['folders' => $folders] = $request->validate([
        'folders' => ['present', 'array', 'list', 'max:30'],
        'folders.*' => ['array:id,name,icon,servers'],
        'folders.*.id' => ['required', 'string', 'regex:/^[a-z0-9]{4,24}$/D', 'distinct:strict'],
        'folders.*.name' => ['required', 'string', 'max:40'],
        'folders.*.icon' => ['nullable', 'string', 'regex:/^[a-z][a-z0-9-]{0,63}$/D'],
        'folders.*.servers' => ['present', 'array', 'list', 'max:300'],
        'folders.*.servers.*' => ['required', 'string', 'uuid', 'distinct:strict'],
    ]);
    // Only servers this person can open are kept, so the list never tells whether another one exists.
    $user = $request->user();
    $asked = array_unique(array_merge(...array_column($folders, 'servers')));
    $servers = Server::query()->whereIn('uuid', $asked)->with('subusers')->get()
        ->filter(fn (Server $server): bool => $user->root_admin || $server->owner_id === $user->id || $server->subusers->contains('user_id', $user->id))->pluck('uuid')->all();
    $folders = array_map(fn (array $one): array => ['servers' => array_values(array_intersect($one['servers'], $servers))] + $one, $folders);
    $extensions->settings('roost')->forUser($user)->set('folders', $folders);

    return ['folders' => $folders];
})->name('folders.keep');
