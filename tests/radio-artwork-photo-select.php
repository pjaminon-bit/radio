<?php
require_once __DIR__.'/../radio-artwork-release-select.php';
require_once __DIR__.'/../radio-artwork-photo-select.php';

function ensurePhoto($condition,$message) {
    if (!$condition) {fwrite(STDERR,"Artist photo test failure: ".$message."\n");exit(1);}
}
$artist = 'Example Artist';
$url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example_Artist.jpg/500px-Example_Artist.jpg';
$page = array('title'=>$artist,'thumbnail'=>array('source'=>$url));
$info = array(
    'descriptionurl'=>'https://commons.wikimedia.org/wiki/File:Example_Artist.jpg',
    'extmetadata'=>array(
        'LicenseShortName'=>array('value'=>'CC BY-SA 4.0'),
        'Artist'=>array('value'=>'<a href="https://commons.wikimedia.org">Jane Photographer</a>')
    )
);
ensurePhoto(artworkWikipediaTitleMatchesArtist('Example Artist (singer)',$artist),
    'Artist disambiguation with the exact artist name is allowed.');
ensurePhoto(artworkWikipediaTitleMatchesArtist('Example Artist (band)',$artist),
    'Band disambiguation with the exact artist name is allowed.');
ensurePhoto(!artworkWikipediaTitleMatchesArtist('Another Artist (singer)',$artist),
    'A different musician must not be accepted.');
ensurePhoto(!artworkWikipediaTitleMatchesArtist('Example Artist (actor)',$artist),
    'Non-musical disambiguation must not be accepted.');
ensurePhoto(artworkCommonsFilename($url)==='Example_Artist.jpg',
    'Resized Commons thumbnails are eligible.');
$originalUrl = 'https://upload.wikimedia.org/wikipedia/commons/c/cb/Example_Artist.png?utm_source=en.wikipedia.org';
ensurePhoto(artworkCommonsFilename($originalUrl)==='Example_Artist.png',
    'Unscaled Commons photos with safe query parameters are eligible.');
$original = $page;$original['thumbnail']['source'] = $originalUrl;
ensurePhoto(artworkLicensedArtistPhoto($artist,$original,$info) !== null,
    'A freely licensed small original should be accepted as an artist photo.');
ensurePhoto(artworkCommonsFilename('https://upload.wikimedia.org/wikipedia/commons/evil/path/test.jpg') === null,
    'Unverified Commons path patterns are rejected.');
ensurePhoto(artworkCommonsFilename('https://example.com/photo.jpg')===null,
    'Unknown image hosts must be rejected.');
ensurePhoto(artworkCommonsFilename('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Photo.svg/500px-Photo.svg.png')===null,
    'SVG is not accepted as a photographic original.');
$thumb = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example_Artist.jpg/500px-Example_Artist.jpg?utm_source=en.wikipedia.org';
ensurePhoto(artworkCommonsFilename($thumb)==='Example_Artist.jpg','Current Wikimedia thumbnail host');
$thumbPage = $page; $thumbPage['thumbnail']['source'] = $thumb;
ensurePhoto(artworkLicensedArtistPhoto($artist,$thumbPage,$info) !== null,'Licensed thumbnail host');
ensurePhoto(artworkCommonsFilename(str_replace('thumb.wikimedia.org','thumb.wikimedia.org.evil.example',$thumb))===null,'Host suffix attack');
ensurePhoto(artworkCommonsFilename(str_replace('thumb.wikimedia.org','thumb.wikimedia.org:8443',$thumb))===null,'Unexpected port');
ensurePhoto(artworkCommonsFilename(str_replace('/commons/','/en/',$thumb))===null,'Non-Commons image');
ensurePhoto(artworkWikipediaLookupTitles('IRON MAIDEN')==='IRON MAIDEN|Iron Maiden','Uppercase names get a case variant');
ensurePhoto(artworkWikipediaLookupTitles('Jamie Cullum')==='Jamie Cullum','Existing mixed case remains unchanged');
ensurePhoto(artworkWikipediaLookupTitles('A|B')==='','Do not treat incoming pipe as a title list');
$photo = artworkLicensedArtistPhoto($artist,$page,$info);
ensurePhoto($photo !== null && ($photo['kind'] ?? '') === 'artist',
    'A valid freely-licensed photograph should be accepted.');
ensurePhoto(strpos($photo['creditLabel'],'Jane Photographer')!==false &&
    strpos($photo['creditLabel'],'CC BY-SA 4.0')!==false,
    'Author and license must appear in visible credit.');
$missing = $info;unset($missing['extmetadata']['Artist']);
ensurePhoto(artworkLicensedArtistPhoto($artist,$page,$missing)===null,
    'Attribution licenses must not be displayed without an author.');
$unfree = $info;$unfree['extmetadata']['LicenseShortName']['value']='All rights reserved';
ensurePhoto(artworkLicensedArtistPhoto($artist,$page,$unfree)===null,
    'Non-free artist photos must be excluded.');
$wrong = $page;$wrong['title']='Another Artist';
ensurePhoto(artworkLicensedArtistPhoto($artist,$wrong,$info)===null,
    'A different artist page must never supply a photo.');
echo "Artist photo fallback: matching, security and Commons license OK\n";
