<?php

/*
 * Belgian now-playing endpoint for the radio player
 *
 * VRT:
 *   - program + artwork: official VRT MAX GraphQL
 *   - track: server-rendered playlist mirrors, parsed defensively
 *
 * DPG:
 *   - JOE België is served here
 *   - Qmusic België and Willy are fetched directly in radio.html because
 *     those APIs work in the browser but may return HTTP 403 to server IPs.
 *
 * This endpoint is station-allowlisted and is not a generic proxy.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('Pragma: no-cache');
header('X-Content-Type-Options: nosniff');

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    respond(array('error' => 'method_not_allowed'));
}

$rawStation = $_GET['station'] ?? '';
$station = is_string($rawStation) && strlen($rawStation) <= 64
    ? strtolower(trim($rawStation))
    : '';

// Explicit isolated diagnostic opt-in only. A public query flag is not authorization.
$debug = getenv('RADIO_METADATA_DEBUG') === '1' && isset($_GET['debug']) && $_GET['debug'] === '1';

$stations = array(
    'arrow' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.player.arrow.nl/arrowcr',
        'label' => 'Arrow Classic Rock'
    ),
    'veronicanonstop' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.radioveronica.nl/dab02',
        'label' => 'Radio Veronica Non-Stop'
    ),
    'tukkerfm' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.tukkerfm.nl/tukkerfm',
        'label' => 'Tukker FM'
    ),
    'qmusiclimburg' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://audio-streaming.qmusic.nl/Qmusic_qlmb.mp3',
        'label' => 'Qmusic Limburg'
    ),
    'veronica80s' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.radioveronica.nl/dab01',
        'label' => 'Radio Veronica De Beste 80\'s'
    ),
    'veronicarock' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11.mp3',
        'label' => 'Radio Veronica Rock Radio'
    ),
    'radio106070' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR18.mp3',
        'label' => 'Radio 10 60\'s & 70\'s Hits'
    ),
    'radio10top4000' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR24.mp3',
        'label' => 'Radio 10 Top 4000'
    ),
    'joenonstop' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://audio-streaming.joe.nl/Joe_nl_nonstop_high.aac',
        'label' => 'JOE Non-Stop'
    ),
    'sky0010' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR05.mp3',
        'label' => 'Sky Radio 00\'s & 10\'s'
    ),
    'sky80s' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR04.mp3',
        'label' => 'Sky Radio 80\'s Hits'
    ),
    'skyhitswork' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR24.mp3',
        'label' => 'Sky Radio Hits@Work'
    ),
    'skytop1000' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR07.mp3',
        'label' => 'Sky Radio Top 1000'
    ),
    'skysmooth' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR15.mp3',
        'label' => 'Sky Radio Smooth Hits'
    ),
    'skysummer' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR28.mp3',
        'label' => 'Sky Radio Summer Hits'
    ),
    'sublimejazz' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.sublime.nl/web21_mp3',
        'label' => 'Sublime Jazz'
    ),
    'sublimesoul' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.sublime.nl/web22_mp3',
        'label' => 'Sublime Soul Classics'
    ),
    'sublimechill' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.sublime.nl/web23_mp3',
        'label' => 'Sublime Sunday Chill'
    ),
    'sublimerb' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.sublime.nl/web20_mp3',
        'label' => 'Sublime R&B 90\'s & 00\'s'
    ),
    'qmusicnl' => array(
        'kind' => 'nl-icy',
        'stream' => 'https://stream.qmusic.nl/nederlandstalig/mp3',
        'label' => 'Qmusic Nederlandstalig'
    ),
    'skychristmas' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR08.mp3',
        'label' => 'Sky Radio Christmas'
    ),

    'qchristmas' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://stream.qmusic.nl/thema/mp3',
        'label' => 'Qmusic Christmas'
    ),

    'joechristmas' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://audio-streaming.joe.be/joe-christmas.aac',
        'label' => 'JOE Christmas'
    ),

    'nostalgiechristmas' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://stream.rcs.revma.com/hdv48cq4ehuvv',
        'label' => 'Nostalgie Christmas'
    ),

    'noordzeekerstbe' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://stream.noordzee105.be/krn',
        'label' => 'Kerstradio Noordzee'
    ),

    'beonexmas' => array(
        'kind' => 'christmas-icy',
        'stream' => 'https://live.radiostudio.be/beonexmas',
        'label' => 'Be One Xmas'
    ),

    'stubru' => array(
        'kind' => 'vrt-html',
        'page' => '/kanalen/studio-brussel',
        'track_urls' => array(
            'https://nuopstubru.appspot.com/',
            'https://www.nuopstubru.appspot.com/',
            'https://nuopderadio.be/stubru/'
        )
    ),

    'tijdloze' => array(
        'kind' => 'vrt-radiomenu',
        'page' => '/kanalen/de-tijdloze',
        'track_urls' => array(
            'https://radio.menu/stations/stubru-be-studio-brussel-de-tijdloze/playlist/'
        )
    ),

    'mnm' => array(
        'kind' => 'vrt-html',
        'page' => '/kanalen/mnm',
        'track_urls' => array(
            'https://nuopstubru.appspot.com/mnm/',
            'https://www.nuopstubru.appspot.com/mnm/',
            'https://nuopderadio.be/mnm/'
        )
    ),

    'klara' => array(
        'kind' => 'vrt-html',
        'page' => '/kanalen/klara',
        'track_urls' => array(
            'https://nuopstubru.appspot.com/klara/',
            'https://www.nuopstubru.appspot.com/klara/',
            'https://nuopderadio.be/klara/'
        )
    ),

    'vrt1' => array(
        'kind' => 'vrt-html',
        'page' => '/radio1',
        'track_urls' => array(
            'https://nuopstubru.appspot.com/radio1/',
            'https://www.nuopstubru.appspot.com/radio1/',
            'https://nuopderadio.be/radio1/'
        )
    ),

    'radio2limburg' => array(
        'kind' => 'vrt-html',
        'page' => '/radio2',
        'track_urls' => array(
            'https://nuopstubru.appspot.com/radio2/',
            'https://www.nuopstubru.appspot.com/radio2/',
            'https://nuopderadio.be/radio2/'
        )
    ),

    'mnmhits' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/mnm_hits-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/mnm_hits/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'MNM Hits',
        'playlist_urls' => ['https://nuopderadio.be/mnm-hits/', 'https://nuopstubru.appspot.com/mnm-hits/']
    ),

    'dejarennul' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/stubru_dejarennul-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/stubru-dejarennul/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'De Jaren Nul'
    ),

    'bruut' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/stubru_bruut-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/stubru-zware/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'Bruut'
    ),

    'untz' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/stubru_untz-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/stubru-untz/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'UNTZ'
    ),

    'vuurland' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/stubru_tgs-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/stubru-vuurland/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'Vuurland'
    ),

    'radio2relax' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/radio2_relax-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/radio2-unwind/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'Radio 2 Relax'
    ),

    'ketnethits' => array(
        'kind' => 'vrt-icy',
        'stream' => 'https://icecast.vrtcdn.be/ketnetradio-high.mp3',
        'metadata_stream' => 'https://quantumcast.vrtcdn.be/ketnet_hits/mp3-128/quantumcast.vrtcdn.be/',
        'label' => 'Ketnet Hits'
    ),

    'joebe' => array(
        'kind' => 'dpg',
        'track_url' => 'https://api.joe.be/2.4/tracks/plays?limit=1&next=true',
        'referer' => 'https://joe.be/'
    ),

    /* Kept for manual/debug access; radio.html fetches these two directly. */
    'qmusicbe' => array(
        'kind' => 'dpg',
        'track_url' => 'https://api.qmusic.be/2.4/tracks/plays?limit=1&next=true',
        'referer' => 'https://qmusic.be/'
    ),

    'willy' => array(
        'kind' => 'dpg',
        'track_url' => 'https://api.willy.radio/2.4/tracks/plays?limit=1&next=true',
        'referer' => 'https://willy.radio/'
    )
);

if ($station === '' || !isset($stations[$station])) {
    http_response_code(400);
    respond(array('error' => 'invalid_station'));
}

require_once '/opt/radio/public-guard.php';
$requestSlot=radioRequestSlot('metadata');
if (!$requestSlot) {
    http_response_code(503); header('Retry-After: 5');
    respond(['error'=>'temporarily_busy']);
}
$guardDir=radioGuardDirectory();
$metadataFile=$guardDir.'/now-'.$station.'.json';
$cached=radioReadBucket($metadataFile,$station);
if (($cached['expires'] ?? 0)>time()) {
    $response=$cached['result'];
    if (!$debug) unset($response['debug']);
    respond($response);
}
// One lookup per allowlisted station, plus a shared provider concurrency limit.
// Never queue PHP workers behind an upstream request or return stale track data.
$stationLock=radioTryLock($guardDir,'now-'.$station);
if ($stationLock) {
    $cached=radioReadBucket($metadataFile,$station);
    if (($cached['expires'] ?? 0)>time()) {
        $response=$cached['result'];
        if (!$debug) unset($response['debug']);
        respond($response);
    }
}
$providerSlot=$stationLock?radioProviderSlot('metadata'):null;
if (!$providerSlot || !radioAllowProviderRequest('metadata')) {
    http_response_code(503);
    header('Retry-After: 5');
    respond(['error'=>'temporarily_busy']);
}
$config = $stations[$station];

$program = '';
$image = '';
$track = null;
$trackSource = '';
$errors = array();
$attempts = array();

if ($config['kind'] === 'vrt-html' || $config['kind'] === 'vrt-radiomenu') {
    $vrt = fetchVrtChannel($config['page']);

    if (isset($vrt['program'])) {
        $program = cleanText($vrt['program']);
    }

    if (isset($vrt['image'])) {
        $image = cleanText($vrt['image']);
    }

    if (isset($vrt['error'])) {
        $errors[] = $vrt['error'];
    }

    if ($config['kind'] === 'vrt-html') {
        $result = fetchFirstPlaylistTrack($config['track_urls'], $attempts);
    } else {
        $result = fetchFirstRadioMenuTrack($config['track_urls'], $attempts);
    }

    if (isset($result['artist'], $result['title'])) {
        $track = $result;
        $trackSource = isset($result['_source']) ? $result['_source'] : 'playlist';
        unset($track['_source']);
    } elseif (isset($result['error'])) {
        $errors[] = $result['error'];
    }

    /*
     * Last fallback: VRT ChannelPage sometimes still contains Artist - Title.
     */
    if ($track === null && isset($vrt['track']) && is_array($vrt['track'])) {
        $track = $vrt['track'];
        $trackSource = 'vrt-graphql';
    }

} elseif ($config['kind'] === 'vrt-icy') {
    // The broadcaster now lists new Quantumcast endpoints. Keep the existing
    // audio URLs unchanged and try the current metadata endpoints first, after
    // the known fresh playlist mirrors for MNM Hits. No old track is invented.
    require_once '/opt/radio/vrt-playlist.php';
    $result = resolveVrtThemeTrack($config,
        static function ($url, $timeout) {
            $request = httpRequest($url, 'GET',
                ['Accept: text/html', 'Cache-Control: no-cache', 'Pragma: no-cache'], null, $timeout);
            return $request['ok'] && $request['body'] !== ''
                ? recentVrtPlaylistTrack($request['body'])
                : ['error'=>'playlist_request_failed'];
        },
        static function ($url, $label, $timeout) {
            return fetchVrtIcyTrack($url, $label, $timeout);
        });
    if (isset($result['artist'], $result['title'])) {
        $track = ['artist'=>$result['artist'], 'title'=>$result['title']];
        $trackSource = $result['source'];
    } else {
        $errors[] = $result['error'] ?? 'vrt_theme_track_unavailable';
    }
} elseif ($config['kind'] === 'nl-icy') {
    if ($station==='arrow') {
        $started=microtime(true);
        $result=fetchVrtIcyTrack($config['stream'],$config['label'],2.5);
        if (!isset($result['artist'],$result['title'])) {
            $remaining=5-(microtime(true)-$started);
            if ($remaining>0.5) {
                $alternate=fetchVrtIcyTrack('https://stream.player.arrow.nl/arrow',$config['label'],$remaining);
                if (isset($alternate['artist'],$alternate['title']) ||
                    in_array($result['error']??'',['icy_unavailable','icy_curl_unavailable'],true)) $result=$alternate;
            }
        }
    } else {
        $result=fetchVrtIcyTrack($config['stream'],$config['label'],5);
    }
    if (isset($result['artist'],$result['title'])) {
        $track=$station === 'qmusiclimburg'
            ? ['artist'=>$result['title'],'title'=>$result['artist']]
            : ['artist'=>$result['artist'],'title'=>$result['title']];
        $trackSource='nl-icy';
    } elseif (isset($result['error'])) {
        $errors[]=$result['error'];
    }
} elseif ($config['kind'] === 'christmas-icy') {
    $result = fetchVrtIcyTrack($config['stream'], $config['label'], 5);
    if (isset($result['artist'], $result['title'])) {
        require_once '/opt/radio/christmas-metadata.php';
        $track = normalizeChristmasTrack(['artist'=>$result['artist'], 'title'=>$result['title']], $station);
        $trackSource = 'christmas-icy';
    } elseif (isset($result['error'])) {
        $errors[] = $result['error'];
    }
} else {
    $result = fetchDpgTrack(
        $config['track_url'],
        isset($config['referer']) ? $config['referer'] : ''
    );

    if (isset($result['artist'], $result['title'])) {
        $track = $result;
        $trackSource = 'dpg';
    } elseif (isset($result['error'])) {
        $errors[] = $result['error'];
    }

    if (isset($result['_attempt'])) {
        $attempts[] = $result['_attempt'];
    }
}

if ($station==='arrow' && $track===null && array_intersect($errors,['icy_unavailable','icy_curl_unavailable'])) {
    http_response_code(502);
    respond(['error'=>'upstream_unavailable']);
}

$response = array(
    'station' => $station,
    'program' => $program,
    'image' => $image
);

if ($track !== null) {
    $response['artist'] = $track['artist'];
    $response['title'] = $track['title'];
    $response['source'] = $trackSource;
} else {
    $response['noTrack'] = true;
}

$response['debug'] = array(
    'kind' => $config['kind'],
    'errors' => $errors,
    'attempts' => $attempts
);
// Short, shared snapshots only: no old song presented as current.
// Diagnostics share the same guard and snapshot; normal output omits details.
radioWriteBucket($metadataFile,$station,[
    'expires'=>time()+($track===null?3:8),'result'=>$response
]);
if (!$debug) unset($response['debug']);
respond($response);


/* =========================================================
 * RESPONSE / TEXT HELPERS
 * ========================================================= */

function respond($data)
{
    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}


function cleanText($value)
{
    if ($value === null) {
        return '';
    }

    $text = html_entity_decode(
        (string) $value,
        ENT_QUOTES | ENT_HTML5,
        'UTF-8'
    );

    /* Byte-safe: do not let one invalid upstream byte kill the whole parse. */
    $text = preg_replace('/[\x00-\x1F\x7F]/', ' ', $text);
    $text = preg_replace('/\s+/', ' ', $text);

    return trim((string) $text);
}


function splitTrack($value)
{
    $text = cleanText($value);

    if ($text === '') {
        return null;
    }

    /*
     * Common mojibake forms are deliberately included because some older
     * playlist pages do not declare/serve their encoding consistently.
     */
    $separators = array(
        ' – ',
        ' — ',
        ' - ',
        ' â ',
        ' â€” '
    );

    foreach ($separators as $separator) {
        $position = strpos($text, $separator);

        if ($position === false || $position <= 0) {
            continue;
        }

        $artist = cleanText(substr($text, 0, $position));
        $title = cleanText(substr($text, $position + strlen($separator)));

        if ($artist !== '' && $title !== '') {
            return array(
                'artist' => $artist,
                'title' => $title
            );
        }
    }

    return null;
}


function responsePreview($body)
{
    if (!is_string($body) || $body === '') {
        return '';
    }

    $text = preg_replace('#<(script|style)\b[^>]*>.*?</\1>#is', ' ', $body);
    $text = str_ireplace(
        array('</p>', '</li>', '<br>', '<br/>', '<br />'),
        "\n",
        $text
    );
    $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = preg_replace('/[ \t]+/', ' ', $text);
    $text = preg_replace('/\r\n?/', "\n", $text);
    $text = preg_replace('/\n{2,}/', "\n", $text);

    return substr(trim((string) $text), 0, 500);
}


/* =========================================================
 * VRT GRAPHQL
 * ========================================================= */

function fetchVrtChannel($pageId)
{
    $query = <<<'GRAPHQL'
query RadioNowPlaying($pageId: ID!) {
  page(id: $pageId) {
    __typename
    ... on ChannelPage {
      brand
      heading {
        __typename
        ... on Banner {
          title
          description
          image { templateUrl }
        }
      }
    }
  }
}
GRAPHQL;

    $payload = json_encode(array(
        'operationName' => 'RadioNowPlaying',
        'query' => $query,
        'variables' => array('pageId' => $pageId)
    ));

    if ($payload === false) {
        return array('error' => 'vrt_payload_failed');
    }

    $request = httpRequest(
        'https://www.vrt.be/vrtnu-api/graphql/public/v1',
        'POST',
        array(
            'Accept: application/json',
            'Content-Type: application/json',
            'X-VRT-CLIENT-NAME: WEB',
            'Origin: https://www.vrt.be',
            'Referer: https://www.vrt.be/'
        ),
        $payload,
        7
    );

    if (!$request['ok']) {
        return array('error' => 'vrt_request_failed_' . $request['status']);
    }

    $data = json_decode($request['body'], true);

    if (!is_array($data) || !empty($data['errors'])) {
        return array('error' => 'vrt_invalid_response');
    }

    $page = isset($data['data']['page']) && is_array($data['data']['page'])
        ? $data['data']['page']
        : array();

    $heading = isset($page['heading']) && is_array($page['heading'])
        ? $page['heading']
        : array();

    $program = isset($heading['title']) ? cleanText($heading['title']) : '';
    $description = isset($heading['description']) ? cleanText($heading['description']) : '';
    $image = isset($heading['image']['templateUrl'])
        ? cleanText($heading['image']['templateUrl'])
        : '';

    return array(
        'program' => $program,
        'image' => $image,
        'track' => splitTrack($description)
    );
}


/* =========================================================
 * VRT SERVER-RENDERED PLAYLIST
 * ========================================================= */

function fetchFirstPlaylistTrack($urls, &$attempts)
{
    $lastError = 'playlist_all_sources_failed';

    foreach ($urls as $url) {
        $request = fetchHtmlPage($url);

        $attempt = array(
            'url' => $url,
            'status' => $request['status'],
            'finalUrl' => $request['final_url'],
            'contentType' => $request['content_type']
        );

        if (!$request['ok'] || $request['body'] === '') {
            $attempt['result'] = 'request_failed';
            $attempt['preview'] = responsePreview($request['body']);
            $attempts[] = $attempt;
            $lastError = 'playlist_request_failed_' . $request['status'];
            continue;
        }

        $parsed = parseVrtPlaylistHtml($request['body']);

        if (isset($parsed['artist'], $parsed['title'])) {
            $attempt['result'] = 'track';
            $attempts[] = $attempt;
            $parsed['_source'] = $url;
            return $parsed;
        }

        $attempt['result'] = isset($parsed['error']) ? $parsed['error'] : 'parse_failed';
        $attempt['preview'] = responsePreview($request['body']);
        $attempts[] = $attempt;

        if (isset($parsed['error'])) {
            $lastError = $parsed['error'];
        }
    }

    return array('error' => $lastError);
}


function parseVrtPlaylistHtml($html)
{
    /*
     * Fast path: first time <p> followed by the current item <p>.
     * No /u modifier: upstream encoding must not invalidate the whole regex.
     */
    if (preg_match(
        '#<p\b[^>]*>\s*(\d{1,2}:\d{2})\s*</p>\s*<p\b[^>]*>(.*?)</p>#is',
        $html,
        $match
    )) {
        $candidate = cleanText(strip_tags($match[2]));
        $track = splitTrack($candidate);

        if ($track !== null) {
            return $track;
        }

        /*
         * If the current row is clearly news/non-music, do not lie by showing
         * the previous song as current.
         */
        if ($candidate !== '') {
            return array('error' => 'playlist_current_item_not_track');
        }
    }

    /*
     * DOM path: handles extra elements/attributes between the <p> nodes.
     */
    if (class_exists('DOMDocument')) {
        $dom = new DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $loaded = $dom->loadHTML($html);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        if ($loaded) {
            $xpath = new DOMXPath($dom);
            $nodes = $xpath->query('//main//p | //body//p');

            if ($nodes) {
                for ($i = 0; $i < $nodes->length; $i++) {
                    $time = cleanText($nodes->item($i)->textContent);

                    if (!preg_match('/^\d{1,2}:\d{2}$/', $time)) {
                        continue;
                    }

                    for ($j = $i + 1; $j < min($nodes->length, $i + 4); $j++) {
                        $candidate = cleanText($nodes->item($j)->textContent);

                        if ($candidate === '' || stripos($candidate, 'Album:') === 0) {
                            continue;
                        }

                        $track = splitTrack($candidate);

                        if ($track !== null) {
                            return $track;
                        }

                        return array('error' => 'playlist_current_item_not_track');
                    }
                }
            }
        }
    }

    /*
     * Last-resort text parser. This intentionally ignores HTML structure.
     */
    $text = str_ireplace(
        array('</p>', '</li>', '<br>', '<br/>', '<br />'),
        "\n",
        $html
    );

    $text = html_entity_decode(
        strip_tags($text),
        ENT_QUOTES | ENT_HTML5,
        'UTF-8'
    );

    $lines = preg_split(
        '/\r?\n/',
        $text
    );

    $cleanLines = array();

    foreach ($lines as $line) {
        $line = cleanText($line);

        if ($line !== '') {
            $cleanLines[] = $line;
        }
    }

    for ($i = 0; $i < count($cleanLines); $i++) {
        if (!preg_match('/^\d{1,2}:\d{2}$/', $cleanLines[$i])) {
            continue;
        }

        $parts = array();

        for ($j = $i + 1; $j < min(count($cleanLines), $i + 7); $j++) {
            $line = $cleanLines[$j];

            if (
                preg_match('/^\d{1,2}:\d{2}$/', $line) ||
                stripos($line, 'Album:') === 0 ||
                strcasecmp($line, 'Meer...') === 0
            ) {
                break;
            }

            $parts[] = $line;

            $track = splitTrack(
                implode(
                    ' ',
                    $parts
                )
            );

            if ($track !== null) {
                return $track;
            }
        }

        if (!empty($parts)) {
            return array(
                'error' => 'playlist_current_item_not_track'
            );
        }
    }

    return array(
        'error' => 'playlist_current_item_missing'
    );
}


/* =========================================================
 * DE TIJDLOZE / RADIO.MENU
 * ========================================================= */

function fetchFirstRadioMenuTrack($urls, &$attempts)
{
    $lastError = 'radiomenu_all_sources_failed';

    foreach ($urls as $url) {
        $request = fetchHtmlPage($url);

        $attempt = array(
            'url' => $url,
            'status' => $request['status'],
            'finalUrl' => $request['final_url'],
            'contentType' => $request['content_type']
        );

        if (!$request['ok'] || $request['body'] === '') {
            $attempt['result'] = 'request_failed';
            $attempt['preview'] = responsePreview($request['body']);
            $attempts[] = $attempt;
            $lastError = 'radiomenu_request_failed_' . $request['status'];
            continue;
        }

        $parsed = parseRadioMenuHtml($request['body']);

        if (isset($parsed['artist'], $parsed['title'])) {
            $attempt['result'] = 'track';
            $attempts[] = $attempt;
            $parsed['_source'] = $url;
            return $parsed;
        }

        $attempt['result'] = isset($parsed['error']) ? $parsed['error'] : 'parse_failed';
        $attempt['preview'] = responsePreview($request['body']);
        $attempts[] = $attempt;

        if (isset($parsed['error'])) {
            $lastError = $parsed['error'];
        }
    }

    return array(
        'error' => $lastError
    );
}


function parseRadioMenuHtml($html)
{
    if (
        preg_match_all(
            '#<li\b[^>]*>(.*?)</li>#is',
            $html,
            $matches
        )
    ) {
        $limit = min(
            12,
            count($matches[1])
        );

        for ($i = 0; $i < $limit; $i++) {
            $candidate = preg_replace(
                '#<time\b[^>]*>.*?</time>#is',
                '',
                $matches[1][$i]
            );

            $candidate = cleanText(
                strip_tags($candidate)
            );

            if (
                $candidate === '' ||
                preg_match(
                    '/^(De Tijdloze|VRT Studio Brussel De Tijdloze)$/i',
                    $candidate
                )
            ) {
                continue;
            }

            $track = splitTrack($candidate);

            if ($track !== null) {
                return $track;
            }
        }
    }

    /*
     * Text fallback.
     */
    $text = str_ireplace(
        array(
            '</li>',
            '<br>',
            '<br/>',
            '<br />'
        ),
        "\n",
        $html
    );

    $text = html_entity_decode(
        strip_tags($text),
        ENT_QUOTES | ENT_HTML5,
        'UTF-8'
    );

    $lines = preg_split(
        '/\r?\n/',
        $text
    );

    $limit = 0;

    foreach ($lines as $line) {
        $line = cleanText($line);

        if ($line === '') {
            continue;
        }

        $line = preg_replace(
            '/^\d{1,2}:\d{2}\s*/',
            '',
            $line
        );

        $line = cleanText($line);

        if (
            $line === '' ||
            preg_match(
                '/^(De Tijdloze|VRT Studio Brussel De Tijdloze)$/i',
                $line
            )
        ) {
            continue;
        }

        $track = splitTrack($line);

        if ($track !== null) {
            return $track;
        }

        $limit++;

        if ($limit >= 20) {
            break;
        }
    }

    return array(
        'error' => 'radiomenu_current_track_missing'
    );
}


/* =========================================================
 * DPG
 * ========================================================= */

function fetchDpgTrack($url, $referer)
{
    $origin = '';

    if ($referer !== '') {
        $parts = parse_url($referer);

        if (
            isset($parts['scheme']) &&
            isset($parts['host'])
        ) {
            $origin =
                $parts['scheme'] .
                '://' .
                $parts['host'];
        }
    }

    $headers = array(
        'Accept: application/json, text/plain, */*',
        'Accept-Language: nl-NL,nl;q=0.9,en;q=0.8'
    );

    if ($origin !== '') {
        $headers[] =
            'Origin: ' .
            $origin;
    }

    if ($referer !== '') {
        $headers[] =
            'Referer: ' .
            $referer;
    }

    $request = httpRequest(
        $url,
        'GET',
        $headers,
        null,
        7
    );

    $attempt = array(
        'url' => $url,
        'status' => $request['status'],
        'finalUrl' => $request['final_url'],
        'contentType' => $request['content_type'],
        'preview' => responsePreview($request['body'])
    );

    if (!$request['ok']) {
        return array(
            'error' => 'dpg_request_failed_' . $request['status'],
            '_attempt' => $attempt
        );
    }

    $data = json_decode(
        $request['body'],
        true
    );

    $item =
        isset($data['played_tracks'][0]) &&
        is_array($data['played_tracks'][0])
            ? $data['played_tracks'][0]
            : null;

    if ($item === null) {
        return array(
            'error' => 'dpg_track_missing',
            '_attempt' => $attempt
        );
    }

    $artist =
        isset($item['artist']['name'])
            ? cleanText(
                $item['artist']['name']
            )
            : '';

    $title =
        isset($item['title'])
            ? cleanText(
                $item['title']
            )
            : '';

    if (
        $artist === '' ||
        $title === ''
    ) {
        return array(
            'error' => 'dpg_track_invalid',
            '_attempt' => $attempt
        );
    }

    return array(
        'artist' => $artist,
        'title' => $title,
        '_attempt' => $attempt
    );
}


/* =========================================================
 * HTTP
 * ========================================================= */

function fetchHtmlPage($url)
{
    return httpRequest(
        $url,
        'GET',
        array(
            'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
            'Accept-Language: nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7',
            'Cache-Control: no-cache',
            'Pragma: no-cache',
            'Upgrade-Insecure-Requests: 1'
        ),
        null,
        8
    );
}



/* VRT digitale streams: lees hoogstens één actueel ICY-metadatablok.
 * Geen bruikbaar StreamTitle => noTrack; nooit een oude playlist teruggeven. */
function fetchVrtIcyTrack($url, $stationLabel, $timeout = 7)
{
    if (!function_exists('curl_init')) {
        return array('error' => 'icy_curl_unavailable');
    }

    $deadline=microtime(true)+$timeout;
    $status=0;
    for ($hop=0;$hop<=3;$hop++) {
        $remaining=(int)(($deadline-microtime(true))*1000);
        if ($remaining<=0) return ['error'=>'icy_unavailable'];
        $interval = 0;
        $payload = '';
        $complete = false;
        $ch = radioPinnedCurl($url,'stream');
        if (!$ch) return array('error' => 'icy_unavailable');

        curl_setopt_array($ch, array(
            CURLOPT_CONNECTTIMEOUT_MS => min(2000,$remaining),
            CURLOPT_TIMEOUT_MS => $remaining,
            CURLOPT_HTTPHEADER => array('Icy-MetaData: 1', 'Accept: */*'),
            CURLOPT_USERAGENT => 'RadioPlayer/2.0',
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_HEADERFUNCTION => function ($ch, $line) use (&$interval) {
                if (preg_match('/^icy-metaint:\s*(\d+)/i', trim($line), $match)) {
                    $interval = (int) $match[1];
                }
                return strlen($line);
            },
            CURLOPT_WRITEFUNCTION => function ($ch, $chunk) use (&$interval, &$payload, &$complete) {
                if ($interval < 1 || $interval > 262144) {
                    return 0;
                }
                $limit = $interval + 1 + 4080;
                $payload .= substr($chunk, 0, max(0, $limit - strlen($payload)));
                if (strlen($payload) > $interval) {
                    $length = ord($payload[$interval]) * 16;
                    if (strlen($payload) >= $interval + 1 + $length) {
                        $complete = true;
                        return 0;
                    }
                }
                if (strlen($payload) >= $limit) {
                    return 0;
                }
                return strlen($chunk);
            }
        ));

        /* De schrijfcallback stopt de stream bewust na het eerste metadatablok. */
        curl_exec($ch);
        $errno = curl_errno($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $next=curl_getinfo($ch,CURLINFO_REDIRECT_URL);
        curl_close($ch);
        if (!in_array($status,[301,302,303,307,308],true) || !$next) {
            // An intentional write abort after a complete ICY block is success.
            if (!$complete && $errno) radioLogUpstreamFailure('stream','curl',$errno);
            elseif ($status>=400) radioLogUpstreamFailure('stream','http',$status);
            break;
        }
        $url=$next; // the next hop is independently validated and pinned

    }

    if ($status !== 200 || !$complete) {
        return array('error' => 'icy_unavailable');
    }

    $length = ord($payload[$interval]) * 16;
    if ($length === 0) {
        return array('error' => 'icy_empty');
    }
    $block = substr($payload, $interval + 1, $length);
    if (!preg_match("/StreamTitle\s*=\s*'(.*?)'\s*;/is", $block, $match)) {
        return array('error' => 'icy_missing_title');
    }
    $raw = cleanText($match[1]);
    if ($raw === '' || strlen($raw) > 240 ||
        preg_match('~https?://|www\.|\b(advert|reclame|jingle|promo)\b~i', $raw)) {
        return array('error' => 'icy_non_music');
    }

    $track = splitTrack($raw);
    if ($track === null) {
        return array('error' => 'icy_not_artist_title');
    }

    /* Stationnamen en jingles vormen geen artiest/titel-combinatie. */
    $artist = strtolower($track['artist']);
    $label = strtolower(cleanText($stationLabel));
    if ($artist === $label || $artist === 'vrt' ||
        preg_match('/^(vrt\s+)?(studio brussel(?:\s+(?:zware gitaren|bruut|de jaren nul|untz|vuurland))?|radio\s*2(?:\s+relax)?|mnm(?:\s+hits)?|ketnet(?:\s+hits)?)$/i', $artist)) {
        return array('error' => 'icy_station_ident');
    }
    return $track;
}

function httpRequest($url, $method, $headers, $body, $timeout)
{
    $failure=['ok'=>false,'body'=>'','status'=>0,'final_url'=>'','content_type'=>''];
    $deadline=microtime(true)+$timeout;
    for ($hop=0;$hop<=5;$hop++) {
        $ch=radioPinnedCurl($url,'metadata');
        if (!$ch) return $failure;
        $remaining=(int)(($deadline-microtime(true))*1000);
        if ($remaining<=0) { curl_close($ch); return $failure; }
        $response='';
        $options=[
            CURLOPT_CONNECTTIMEOUT_MS=>min(2000,$remaining), CURLOPT_TIMEOUT_MS=>$remaining,
            CURLOPT_USERAGENT=>'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36',
            CURLOPT_HTTPHEADER=>$headers, CURLOPT_ENCODING=>'',
            CURLOPT_WRITEFUNCTION=>static function($ch,$chunk) use (&$response) {
                if (strlen($response)+strlen($chunk)>2*1024*1024) return 0;
                $response.=$chunk;
                return strlen($chunk);
            }
        ];
        if ($method==='POST') { $options[CURLOPT_POST]=true; $options[CURLOPT_POSTFIELDS]=$body; }
        curl_setopt_array($ch,$options);
        $ok=curl_exec($ch);
        $errno=curl_errno($ch);
        $status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
        $type=(string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);
        $next=curl_getinfo($ch,CURLINFO_REDIRECT_URL);
        curl_close($ch);
        if ($ok===false) { radioLogUpstreamFailure('metadata','curl',$errno); return $failure; }
        if ($status>=400) radioLogUpstreamFailure('metadata','http',$status);
        if (in_array($status,[301,302,303,307,308],true) && $next) {
            if ($status===303 || (in_array($status,[301,302],true) && $method==='POST')) {
                $method='GET'; $body=null;
            }
            $url=$next; // no automatic redirects or insecure fallback
            continue;
        }
        return ['ok'=>$status>=200 && $status<300,'body'=>$response,
            'status'=>$status,'final_url'=>$url,'content_type'=>$type];
    }
    return $failure;
}
