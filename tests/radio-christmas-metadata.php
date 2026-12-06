<?php
require '/opt/radio/christmas-metadata.php';

$cases = [
    ['qchristmas', 'Merry Christmas', 'ED SHEERAN & ELTON JOHN', 'ED SHEERAN & ELTON JOHN', 'Merry Christmas'],
    ['joechristmas', 'LOVE UNLIMITED', "It May Be Winter Outside It May Be Winter Outside (But In My Heart It's Spring)", 'LOVE UNLIMITED', "It May Be Winter Outside (But In My Heart It's Spring)"],
    ['joechristmas', 'U2', 'Christmas (Baby Please Come Home)', 'U2', 'Christmas (Baby Please Come Home)'],
    ['joechristmas', 'Dean Martin', 'Let It Snow! Let It Snow! Let It Snow!', 'Dean Martin', 'Let It Snow! Let It Snow! Let It Snow!'],
    ['nostalgiechristmas', 'U2', 'Christmas (Baby Please Come Home)', 'U2', 'Christmas (Baby Please Come Home)'],
    ['skychristmas', 'Meghan Trainor', "It's Beginning To Look A Lot Like Christmas", 'Meghan Trainor', "It's Beginning To Look A Lot Like Christmas"],
];
foreach ($cases as [$station, $artist, $title, $expectedArtist, $expectedTitle]) {
    $actual = normalizeChristmasTrack(['artist'=>$artist,'title'=>$title], $station);
    if ($actual !== ['artist'=>$expectedArtist,'title'=>$expectedTitle]) {
        throw new RuntimeException($station . ': ' . json_encode($actual));
    }
}
echo "Christmas metadata normalization: all cases passed.\n";
