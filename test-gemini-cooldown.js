const message = 'Please retry in 14h22.065025945s.';

const retryMatch = message.match(
  /retry in (?:(\d+)h)?(?:(\d+)m)?([\d.]+)s/i
);

if (retryMatch) {
  const hours = Number(retryMatch[1] ?? 0);
  const minutes = Number(retryMatch[2] ?? 0);
  const seconds = Number(retryMatch[3] ?? 0);

  const retryDelayMs =
    ((hours * 60 + minutes) * 60 + seconds) * 1000;

  console.log('Hours:', hours);
  console.log('Minutes:', minutes);
  console.log('Seconds:', seconds);
  console.log('Blocked for:', Math.ceil(retryDelayMs / 60000), 'minutes');
  console.log('Cooldown calculation: PASSED');
} else {
  console.log('Cooldown calculation: FAILED');
}