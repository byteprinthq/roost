#!/usr/bin/env bash
# move.sh <panel container> <url> <old .byp> <new folder of Roost>: a panel with Roost 2.3.1 and every one of its 248
# settings changed is updated, and everything the browser shows is compared. Needs a test panel of its own with one server,
# the administrator `admin`, PANEL_PASSWORD, BYP (the tool), BYP_HOME and BYP_PANEL. Removes nothing.
set -e; cd "$(dirname "$0")"; panel=$1 url=$2 old=$3 new=$4
work=$(mktemp -d "${TEMP_DIR:-/tmp}/move-XXXXXX"); export MSYS_NO_PATHCONV=1
"$BYP" install "$old" --yes; "$BYP" theme roost
# As the web server: pictures kept by root cannot be read or replaced by it.
docker cp fill.php "$panel:/tmp/fill.php"; docker exec -u nginx "$panel" timeout 300 php /tmp/fill.php > "$work/filled.json"
git show b959f23:extension.json | node -e 'process.stdout.write(JSON.stringify(JSON.parse(require("fs").readFileSync(0)).theme.settings))' > "$work/settings.json"
node browser.mjs "$url" "$panel" "$work/before" "$work/settings.json"
"$BYP" install "$new" --yes
node browser.mjs "$url" "$panel" "$work/after" "$work/settings.json"
node compare.mjs "$work/before" "$work/after"
echo "kept in $work"
