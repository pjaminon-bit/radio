FROM php:8.3-apache
RUN a2enmod headers && php -r 'exit(extension_loaded("curl") && class_exists("DOMDocument") ? 0 : 1);'
WORKDIR /var/www/html
COPY radio.html radio-sw.js radio-manifest.json .htaccess ./
COPY be-nowplaying.php radio-artwork*.php ./
COPY apple-touch-icon.png android-chrome-*.png ./
COPY assets/radio/ assets/radio/
EXPOSE 80
