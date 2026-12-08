#!/bin/sh
set -eu
(
    while true; do
        su -s /bin/sh www-data -c 'php /opt/radio/artwork-prune.php' || echo 'Artwork cleanup failed' >&2
        sleep 86400
    done
) &
exec apache2-foreground
