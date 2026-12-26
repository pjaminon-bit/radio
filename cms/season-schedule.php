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
