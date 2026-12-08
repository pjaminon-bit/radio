<?php
require_once __DIR__.'/../cms/vrt-playlist.php';
function ensurePlaylist($value,$message) {
    if (!$value) throw new RuntimeException($message);
}
$now = new DateTimeImmutable('2026-12-08 14:57:00',new DateTimeZone('Europe/Brussels'));
$html = '<html><meta charset="UTF-8"><main><p>14:56</p><p>Rihanna\n–\nDon\'t Stop The Music</p><p>Album: Good Girl Gone Bad</p><p>14:53</p><p>Pommelien Thijs – Wat Een Idee!?</p></main></html>';
$html = str_replace('\\n', "\n", $html);
$track = recentVrtPlaylistTrack($html,$now);
ensurePlaylist($track === ['artist'=>'Rihanna','title'=>"Don't Stop The Music"],'Newest row and multiline text');
ensurePlaylist(recentVrtPlaylistTrack(str_replace('14:56','14:30',$html),$now)['error']==='playlist_current_item_stale','Old row must not be current');
ensurePlaylist(recentVrtPlaylistTrack(str_replace("Rihanna\n–\nDon't Stop The Music",'Nieuws',$html),$now)['error']==='playlist_current_item_not_track','Do not use earlier track for news');
$midnight = new DateTimeImmutable('2026-12-09 00:01:00',new DateTimeZone('Europe/Brussels'));
ensurePlaylist(recentVrtPlaylistTrack(str_replace('14:56','23:59',$html),$midnight)['artist']==='Rihanna','Midnight rollover');
ensurePlaylist(recentVrtPlaylistTrack('<main><p>No playlist</p></main>',$now)['error']==='playlist_current_item_missing','Missing track');
echo "VRT playlist checks passed\n";
