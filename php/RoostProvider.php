<?php

namespace Roost;

use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\View;
use Illuminate\View\View as Page;
use Pterodactyl\Extensions\ExtensionProvider;
use Pterodactyl\Services\Extensions\ExtensionSettingDefinition;
use Pterodactyl\Services\Extensions\ExtensionSettingsDefinition;

class RoostProvider extends ExtensionProvider
{
    public function register(): void
    {
    }

    public function boot(): void
    {
        // Colours and layout are ours to keep and to put into the page (see Look). After everybody else has booted, so that
        // this runs after the panel's own composer, which is for every view too.
        $this->app->booted(function (): void {
            $look = null;
            View::composer('*', function (Page $page) use (&$look): void {
                rescue(function () use ($page, &$look): void {
                    ($look ??= $this->app->make(Look::class))->paint($page);
                });
            });
        });
        // These are the lists the designer edits.
        $this->registerSettings(new ExtensionSettingsDefinition($this->settings(), [
            ExtensionSettingDefinition::make('content', 'content', Content::EMPTY, ['array'])->frontend()->frontendType('object'),
            // Anybody can read this one, signed in or not: only what is meant for the sign-in page.
            ExtensionSettingDefinition::make('guest', 'guest', Content::EMPTY, ['array'])->frontend()->public()->frontendType('object'),
            // Own icons and fonts by number. The sign-in page needs them too.
            ExtensionSettingDefinition::make('files', 'files', Files::EMPTY, ['array'])->frontend()->public()->frontendType('object'),
        ]));
        $this->loadExtensionTranslations();
        // Only for our own addresses: routes nobody asks for make every page of the panel slower.
        if (OwnRoutes::needed($this->id())) {
            $this->registerApiRoutes();
        }

        // The studio shows the panel inside itself. Only a page of this very panel may do that, and only for an administrator who asks.
        Event::listen(RequestHandled::class, static function (RequestHandled $event): void {
            if ($event->request->isMethod('GET') && $event->request->query->has('roost-preview') && $event->request->user()?->root_admin) {
                $event->response->headers->set('X-Frame-Options', 'SAMEORIGIN');
                $event->response->headers->set('Content-Security-Policy', "frame-ancestors 'self'", false);
            }
        });
    }
}
