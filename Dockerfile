FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS seed
WORKDIR /build
COPY radio.html cms/seed.cjs cms/carnival-expansion.json ./
COPY src/radio/ ./src/radio/
COPY scripts/build-radio.cjs scripts/build-radiodirect-brand.cjs scripts/build-radio-social.cjs ./scripts/
COPY assets/radio/logos/ ./logos/
# Build-only SVG rasterization for platform-compatible PNG social previews.
RUN apk add --no-cache rsvg-convert \
 && node scripts/build-radio.cjs --check && node seed.cjs radio.html defaults.json \
 && node scripts/build-radiodirect-brand.cjs /build/radiodirect-v1 \
 && node scripts/build-radio-social.cjs /build/radiodirect-v1 /build/logos

# Keep the existing PHP and Debian release lines; apply available OS security fixes.
FROM php:8.3-apache@sha256:28e8ffe3a7265b554113c252d42f1367edcc7f2d4d925f87c31b8529e1e58fcd
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y --no-install-recommends \
 && DEBIAN_FRONTEND=noninteractive apt-get purge -y autoconf dpkg-dev g++ gcc make pkg-config re2c linux-libc-dev \
 && rm -rf /var/lib/apt/lists/* \
 && test -z "$(dpkg --audit)" \
 && ! dpkg-query -W -f='${db:Status-Status}' linux-libc-dev 2>/dev/null | grep -qx installed
RUN a2enmod headers rewrite deflate filter setenvif && php -r 'exit(extension_loaded("curl") && class_exists("DOMDocument") && extension_loaded("pdo_sqlite") && in_array("argon2id", password_algos(), true) && function_exists("posix_geteuid") ? 0 : 1);' \
 && install -d -o www-data -g www-data -m 0700 /var/lib/radio
WORKDIR /var/www/html
COPY --from=seed /build/radio.html ./radio.html
COPY radio-sw.js radio-manifest.json robots.txt .htaccess player.php ./
COPY be-nowplaying.php radio-provider.php radio-artwork*.php radio-csp-report.php ./
COPY apple-touch-icon.png android-chrome-*.png ./
COPY assets/radio/ assets/radio/
COPY --from=seed /build/radiodirect-v1/ assets/radio/radiodirect-v1/
COPY beheer/ beheer/
COPY cms/*.php cms/nl-expansion.json cms/nl-expansion-previous.json cms/phase7f-expansion.json cms/carnival-expansion.json /opt/radio/
COPY --from=seed /build/defaults.json /opt/radio/defaults.json
COPY deploy/radio-hardening.conf deploy/radio-hardening.ini /opt/radio/hardening/
RUN cp /opt/radio/hardening/radio-hardening.conf /etc/apache2/conf-available/zz-radio-hardening.conf \
 && cp /opt/radio/hardening/radio-hardening.ini /usr/local/etc/php/conf.d/zz-radio-hardening.ini \
 && a2enmod reqtimeout && a2enconf zz-radio-hardening \
 && chown -R root:root /var/www/html /opt/radio \
 && chmod -R go-w /var/www/html /opt/radio \
 && apache2ctl configtest
COPY scripts/start-radio.sh /usr/local/bin/start-radio.sh
# Fingerprint application/configuration contents AND installed package versions.
# This is a deployment comparison, not a cryptographic attestation of the image.
# The display version records the actual UTC image-build time. Keep it outside
# the content fingerprint so independent CI and Coolify builds remain comparable.
RUN hash="$( { find /var/www/html /opt/radio /usr/local/bin/start-radio.sh -type f -print0 | sort -z | xargs -0 sha256sum; dpkg-query -W -f='${binary:Package} ${Version}\n' | sort; php -r 'echo PHP_VERSION, "\n";'; } | sha256sum | cut -c1-12)" \
 && version="$(date -u +%Y%m%d-%H%M%S)" \
 && printf '{"build":"build-%s","version":"%s"}\n' "$hash" "$version" > radio-version.json
CMD ["sh", "/usr/local/bin/start-radio.sh"]
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD php -r '$c=curl_init("http://127.0.0.1/"); curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>4]); $body=curl_exec($c); exit(curl_getinfo($c,CURLINFO_RESPONSE_CODE)===200 && is_string($body) && str_contains($body,"id=\"stationTitle\"")?0:1);'
