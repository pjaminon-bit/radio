#!/bin/sh
set -eu
# Upgrade only an existing published catalog before Apache serves it.
if [ -f /var/lib/radio/catalog.sqlite ]; then
    su -s /bin/sh www-data -c 'php /opt/radio/nl-expansion.php'
    su -s /bin/sh www-data -c 'php /opt/radio/phase7f-expansion.php'
    su -s /bin/sh www-data -c 'php /opt/radio/gpr-rebrand.php'
    su -s /bin/sh www-data -c 'php /opt/radio/station-stream-repair.php'
    su -s /bin/sh www-data -c 'php /opt/radio/verified-streams-v2.php'
    su -s /bin/sh www-data -c 'php /opt/radio/verified-streams-v3.php'
    su -s /bin/sh www-data -c 'php /opt/radio/retire-pinguin-fiesta.php'
    su -s /bin/sh www-data -c 'php /opt/radio/retire-veronica-rock.php'
    su -s /bin/sh www-data -c 'php /opt/radio/carnival-expansion.php'
    su -s /bin/sh www-data -c 'php /opt/radio/carnival-logos.php'
    su -s /bin/sh www-data -c 'php /opt/radio/carnival-expansion-v2.php'
fi
(
    while true; do
        su -s /bin/sh www-data -c 'php /opt/radio/artwork-prune.php' || echo 'Artwork cleanup failed' >&2
        su -s /bin/sh www-data -c 'php /opt/radio/security-audit.php' || echo 'Security audit cleanup failed' >&2
        sleep 3600
    done
) &
# Opt-in only: no backup is written to the container's ephemeral layer.
if [ "${RADIO_BACKUP_ENABLED:-0}" = "1" ]; then
    (
        while true; do
            su -s /bin/sh www-data -c 'php /opt/radio/backup.php due' || echo 'Radio backup check failed' >&2
            sleep 3600
        done
    ) &
fi
# Optional SEO observer: run outside public HTTP requests and never submit
# before the configured production deployment and indexability are verified.
if [ "${RADIO_SEO_TRACKING_ENABLED:-0}" = "1" ]; then
    (
        sleep 120
        while true; do
            su -s /bin/sh www-data -c 'php /opt/radio/seo-indexing.php' || echo 'SEO observation check failed' >&2
            sleep 3600
        done
    ) &
fi
exec apache2-foreground
