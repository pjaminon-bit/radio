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
$config = ['label'=>'Bruut','metadata_stream'=>'https://quantumcast.vrtcdn.be/stubru-zware/mp3-128/quantumcast.vrtcdn.be/','stream'=>'https://icecast.vrtcdn.be/stubru_bruut-high.mp3'];
$calls = [];
$noPlaylist = static function () { throw new RuntimeException('Unexpected playlist request'); };
$track = resolveVrtThemeTrack($config,$noPlaylist,static function($url,$label,$timeout) use (&$calls,$config) {
    $calls[] = $url;
    ensurePlaylist($timeout > 0 && $timeout <= 3.0,'Bounded ICY attempt');
    return $url === $config['metadata_stream'] ? ['error'=>'icy_station_ident'] : ['artist'=>'Artist','title'=>'Song'];
});
ensurePlaylist($calls === [$config['metadata_stream'],$config['stream']], 'New VRT URL first, legacy fallback');
ensurePlaylist($track === ['artist'=>'Artist','title'=>'Song','source'=>'vrt-icy'],'Successful ICY fallback');
$calls = [];
$track = resolveVrtThemeTrack($config,$noPlaylist,static function($url) use (&$calls) {
    $calls[] = $url; return ['artist'=>'Artist','title'=>'Current song'];
});
ensurePlaylist($calls === [$config['metadata_stream']] && $track['title']==='Current song','No extra request on success');
$config['playlist_urls'] = ['https://nuopderadio.be/mnm-hits/','https://nuopstubru.appspot.com/mnm-hits/'];
$calls = [];
$track = resolveVrtThemeTrack($config,static function($url,$timeout) use (&$calls,$config) {
    $calls[] = $url;
    ensurePlaylist($timeout > 0 && $timeout <= 1.75,'Bounded playlist attempt');
    return $url === $config['playlist_urls'][0] ? ['error'=>'playlist_request_failed'] : ['artist'=>'Artist','title'=>'Mirror song'];
},$noPlaylist);
ensurePlaylist($calls === $config['playlist_urls'] && $track['source']===$config['playlist_urls'][1],'Mirror fallback');
$track = resolveVrtThemeTrack($config,static fn()=>['error'=>'playlist_current_item_not_track'],$noPlaylist);
ensurePlaylist($track === ['error'=>'playlist_current_item_not_track'],'No fabricated current song during non-music');
$track = resolveVrtThemeTrack($config,static fn()=>['error'=>'playlist_current_item_stale'],static fn()=>['error'=>'icy_station_ident']);
ensurePlaylist(!isset($track['title']),'No stale or station-identification track');
echo "VRT playlist checks passed\n";
