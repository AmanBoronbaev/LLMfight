window.orderPanels = function(reserve) {
  if (typeof reserve !== 'number' || !Number.isFinite(reserve) || reserve < 0 || reserve > 30) {
    throw new RangeError('reserve must be a finite number from 0 to 30');
  }

  const bays = 8;
  const area = bays * 6 * 4;
  const base = area / (2 * 1);
  const match = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(reserve));
  const digits = match[1] + (match[2] || '');
  const exponent = Number(match[3] || 0) - (match[2] || '').length;
  let numerator = BigInt(digits) * BigInt(base);
  let denominator = 100n;

  if (exponent >= 0) {
    numerator *= 10n ** BigInt(exponent);
  } else {
    denominator *= 10n ** BigInt(-exponent);
  }

  const spare = Number((numerator + denominator - 1n) / denominator);

  return {
    area: area,
    base: base,
    order: base + spare,
    spare: spare,
    perBay: base / bays
  };
};
