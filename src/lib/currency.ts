import { CurrencyCode, SUPPORTED_CURRENCIES } from "@/types/event";

export function getCurrencyMeta(code: CurrencyCode = "INR") {
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === code) ?? SUPPORTED_CURRENCIES[0]
  );
}

export function toMinorUnits(majorAmount: number): number {
  if (!Number.isFinite(majorAmount)) return 0;
  return Math.round(majorAmount * 100);
}

export function fromMinorUnits(minorAmount: number): number {
  if (!Number.isFinite(minorAmount)) return 0;
  return minorAmount / 100;
}

export function formatCurrencyMinor(
  minorAmount: number,
  currency: CurrencyCode = "INR",
  options?: { compact?: boolean; showDecimals?: boolean }
): string {
  const meta = getCurrencyMeta(currency);
  const major = fromMinorUnits(minorAmount);
  const hasFraction = Math.abs(minorAmount % 100) !== 0;

  if (options?.compact && Math.abs(major) >= 100000 && currency === "INR") {
    const lakhs = major / 100000;
    return `${meta.symbol}${lakhs.toFixed(lakhs % 1 === 0 ? 0 : 2)}L`;
  }

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency: meta.code,
      maximumFractionDigits: options?.showDecimals ?? hasFraction ? 2 : 0,
      minimumFractionDigits: options?.showDecimals && hasFraction ? 2 : 0,
    }).format(major);
  } catch {
    return `${meta.symbol}${major.toLocaleString("en-IN")}`;
  }
}

export function formatCurrencyMajor(
  majorAmount: number,
  currency: CurrencyCode = "INR"
): string {
  return formatCurrencyMinor(toMinorUnits(majorAmount), currency);
}
