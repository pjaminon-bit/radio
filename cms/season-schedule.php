<?php
declare(strict_types=1);

// Date-only inclusive window in the broadcaster's local calendar.
// No cron, mutable global clock or database write at the boundaries.
function radioChristmasDate(mixed $value): bool {
    if (!is_string($value) || !preg_match('/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/D',$value,$parts)) return false;
    return checkdate((int)$parts[2],(int)$parts[3],(int)$parts[1]);
}
function radioValidChristmasSchedule(mixed $value): bool {
    return is_array($value) && count($value)===2 &&
        radioChristmasDate($value['start']??null) && radioChristmasDate($value['end']??null) &&
        strcmp($value['start'],$value['end'])<=0;
}
function radioChristmasAvailable(array $settings,?DateTimeImmutable $now=null): bool {
    if (($settings['christmasEnabled']??false)!==true) return false;
    if (!array_key_exists('christmasSchedule',$settings)) return true;
    $schedule=$settings['christmasSchedule'];
    if (!radioValidChristmasSchedule($schedule)) return false;
    $zone=new DateTimeZone('Europe/Amsterdam');
    $today=($now??new DateTimeImmutable('now',$zone))->setTimezone($zone)->format('Y-m-d');
    return $today>=$schedule['start'] && $today<=$schedule['end'];
}

// Independent Carnaval planning. The master switch always wins, even over
// force-on. Legacy catalogues without Carnaval settings fail closed.
// A year-round channel can remain available outside the seasonal tab period.
const RADIO_CARNIVAL_FIRST_WINDOW = ['start'=>'2027-01-07','end'=>'2027-02-10'];

function radioValidCarnivalSchedule(mixed $value): bool {
    return radioValidChristmasSchedule($value);
}

function radioCarnivalAvailable(array $settings,?DateTimeImmutable $now=null): bool {
    if (($settings['carnivalEnabled']??false)!==true) return false;
    $mode=(array_key_exists('carnivalMode',$settings)?$settings['carnivalMode']:'auto');
    $schedule=(array_key_exists('carnivalSchedule',$settings)?$settings['carnivalSchedule']:RADIO_CARNIVAL_FIRST_WINDOW);
    if (!radioValidCarnivalSchedule($schedule)) return false;
    if ($mode==='on') return true;
    if ($mode!=='auto') return false;
    $zone=new DateTimeZone('Europe/Amsterdam');
    $today=($now??new DateTimeImmutable('now',$zone))->setTimezone($zone)->format('Y-m-d');
    return $today>=$schedule['start'] && $today<=$schedule['end'];
}

function radioCarnivalStationAvailable(array $station,array $settings,?DateTimeImmutable $now=null): bool {
    if (!empty($station['hidden'])) return false;
    if (empty($station['carnival'])) return true;
    if (($settings['carnivalEnabled']??false)!==true) return false;
    $mode=(array_key_exists('carnivalMode',$settings)?$settings['carnivalMode']:'auto');
    if (!in_array($mode,['auto','on','off'],true) ||
        !radioValidCarnivalSchedule((array_key_exists('carnivalSchedule',$settings)?$settings['carnivalSchedule']:RADIO_CARNIVAL_FIRST_WINDOW))) return false;
    return empty($station['carnivalSeasonal']) || radioCarnivalAvailable($settings,$now);
}

// Belgium takes precedence over province names (including Belgian Limburg).
function radioCarnivalRegion(array $station): string {
    if (empty($station['carnival'])) return '';
    if (($station['country']??'')==='BE') return 'belgie';
    if (($station['country']??'')!=='NL') return '';
    return match(strtolower(trim($station['province']??''))) {
        'limburg'=>'limburg','noord-brabant','brabant'=>'brabant',default=>''
    };
}
