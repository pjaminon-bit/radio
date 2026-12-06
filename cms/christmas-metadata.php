<?php

/* Provider-specific corrections observed in live ICY metadata. Keep other
 * providers and legitimate title suffixes unchanged. */
function normalizeChristmasTrack(array $track, string $station): array
{
    // Qmusic's seasonal Thema stream sends "title - artist".
    if ($station === 'qchristmas') {
        [$track['artist'], $track['title']] = [$track['title'], $track['artist']];
    }
    // JOE sometimes repeats the entire leading phrase before a subtitle.
    // Only collapse an exact repeated phrase with at least three words and
    // a trailing parenthesized subtitle; do not strip legitimate subtitles.
    if ($station === 'joechristmas' &&
        preg_match('/^((?:\S+\s+){2,}\S+)\s+\1(\s+\([^()]+\))$/iu', $track['title'], $m)) {
        $track['title'] = $m[1] . $m[2];
    }
    return $track;
}
