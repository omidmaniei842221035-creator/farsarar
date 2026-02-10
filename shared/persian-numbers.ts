const persianDigits = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const persianTens = ['', 'ده', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const persianTeens = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const persianHundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];

function numberToWordsUnder1000(num: number): string {
  if (num === 0) return '';
  if (num < 10) return persianDigits[num];
  if (num < 20) return persianTeens[num - 10];
  if (num < 100) {
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    if (ones === 0) return persianTens[tens];
    return `${persianTens[tens]} و ${persianDigits[ones]}`;
  }
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;
  if (remainder === 0) return persianHundreds[hundreds];
  return `${persianHundreds[hundreds]} و ${numberToWordsUnder1000(remainder)}`;
}

export function numberToWords(num: number): string {
  if (num === 0) return 'صفر';
  if (num < 0) return `منفی ${numberToWords(-num)}`;
  
  const parts: string[] = [];
  
  const milliard = Math.floor(num / 1000000000);
  if (milliard > 0) {
    parts.push(`${numberToWordsUnder1000(milliard)} میلیارد`);
    num %= 1000000000;
  }
  
  const million = Math.floor(num / 1000000);
  if (million > 0) {
    parts.push(`${numberToWordsUnder1000(million)} میلیون`);
    num %= 1000000;
  }
  
  const thousand = Math.floor(num / 1000);
  if (thousand > 0) {
    parts.push(`${numberToWordsUnder1000(thousand)} هزار`);
    num %= 1000;
  }
  
  if (num > 0) {
    parts.push(numberToWordsUnder1000(num));
  }
  
  return parts.join(' و ');
}

export function formatAmountInWords(amount: string | number, currency: string = 'IRR'): string {
  // If already contains Persian amount words, return as-is
  if (typeof amount === 'string') {
    if (amount.includes('میلیون') || amount.includes('میلیارد') || amount.includes('هزار')) {
      return amount.includes('تومان') ? amount : `${amount} تومان`;
    }
  }
  
  let numericValue: number;
  
  if (typeof amount === 'string') {
    const cleaned = amount.replace(/[^\d۰-۹.-]/g, '');
    const westernized = cleaned.replace(/[۰-۹]/g, (d) => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    numericValue = parseInt(westernized, 10) || 0;
  } else {
    numericValue = amount;
  }
  
  if (currency === 'IRR') {
    numericValue = Math.floor(numericValue / 10);
  }
  
  const words = numberToWords(numericValue);
  return `${words} تومان`;
}

export function formatShortAmount(amount: string | number, isRials: boolean = false): string {
  // If already in natural format (contains Persian words), return as-is
  if (typeof amount === 'string') {
    if (amount.includes('میلیون') || amount.includes('میلیارد') || amount.includes('هزار')) {
      // Already formatted, return with تومان if not present
      return amount.includes('تومان') ? amount : `${amount} تومان`;
    }
  }
  
  let numericValue: number;
  
  if (typeof amount === 'string') {
    // Remove commas, Persian commas, and other non-numeric chars except digits
    const cleaned = amount.replace(/[^\d۰-۹.-]/g, '');
    // Convert Persian digits to Western
    const westernized = cleaned.replace(/[۰-۹]/g, (d) => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    numericValue = parseInt(westernized, 10) || 0;
  } else {
    numericValue = amount;
  }
  
  // Only convert Rials to Tomans if explicitly requested
  if (isRials) {
    numericValue = Math.floor(numericValue / 10);
  }
  
  // Format in natural spoken Persian
  if (numericValue >= 1000000000) {
    const milliards = numericValue / 1000000000;
    return `${milliards.toFixed(milliards % 1 === 0 ? 0 : 1)} میلیارد تومان`;
  }
  if (numericValue >= 1000000) {
    const millions = numericValue / 1000000;
    return `${millions.toFixed(millions % 1 === 0 ? 0 : 1)} میلیون تومان`;
  }
  if (numericValue >= 1000) {
    const thousands = numericValue / 1000;
    return `${thousands.toFixed(thousands % 1 === 0 ? 0 : 1)} هزار تومان`;
  }
  return `${numericValue} تومان`;
}
