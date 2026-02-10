/**
 * ساعات تماس مجاز ایران - Call Window Validator
 * Based on Iranian Banking Regulations
 * 
 * قوانین:
 * - شنبه تا چهارشنبه: ۹:۰۰ تا ۱۶:۳۰
 * - پنجشنبه: ۹:۰۰ تا ۱۲:۰۰
 * - جمعه: تماس ممنوع
 * - تعطیلات رسمی: تماس ممنوع
 */

// روزهای هفته به فارسی
export const PERSIAN_DAYS = [
  "یکشنبه",    // 0 - Sunday
  "دوشنبه",    // 1 - Monday
  "سه‌شنبه",   // 2 - Tuesday
  "چهارشنبه",  // 3 - Wednesday
  "پنج‌شنبه",  // 4 - Thursday
  "جمعه",      // 5 - Friday
  "شنبه",      // 6 - Saturday
];

// تنظیمات ساعات کاری
export interface CallWindowConfig {
  // شنبه تا چهارشنبه
  regularDays: {
    start: { hour: number; minute: number };
    end: { hour: number; minute: number };
  };
  // پنج‌شنبه
  thursday: {
    start: { hour: number; minute: number };
    end: { hour: number; minute: number };
  };
  // جمعه - تعطیل
  fridayEnabled: boolean;
  // تعطیلات رسمی
  holidays: string[]; // format: "YYYY-MM-DD"
  // منطقه زمانی
  timezone: string;
}

// تنظیمات پیش‌فرض
export const DEFAULT_CALL_WINDOW: CallWindowConfig = {
  regularDays: {
    start: { hour: 9, minute: 0 },
    end: { hour: 16, minute: 30 },
  },
  thursday: {
    start: { hour: 9, minute: 0 },
    end: { hour: 12, minute: 0 },
  },
  fridayEnabled: false,
  holidays: [
    // نمونه تعطیلات - باید بروز شود
    // "2025-03-20", // نوروز
    // "2025-03-21",
    // "2025-03-22",
    // "2025-03-23",
  ],
  timezone: "Asia/Tehran",
};

// نتیجه بررسی ساعت تماس
export interface CallWindowCheckResult {
  isAllowed: boolean;
  reason?: string;
  currentTime: Date;
  currentDay: string;
  nextAllowedTime?: Date;
  windowStart?: Date;
  windowEnd?: Date;
}

/**
 * تبدیل زمان به منطقه زمانی تهران
 */
function getTehranTime(date: Date = new Date()): Date {
  // ایجاد تاریخ جدید با offset تهران (+3:30 یا +4:30 در تابستان)
  const tehranOffset = 3.5 * 60; // دقیقه
  const localOffset = date.getTimezoneOffset();
  const tehranTime = new Date(date.getTime() + (tehranOffset + localOffset) * 60 * 1000);
  return tehranTime;
}

/**
 * دریافت روز هفته به شمسی (شنبه = 0)
 */
function getPersianDayOfWeek(date: Date): number {
  // در جاوااسکریپت: یکشنبه = 0
  // ما می‌خواهیم: شنبه = 0
  const jsDay = date.getDay();
  // تبدیل: شنبه(6) -> 0, یکشنبه(0) -> 1, ...
  return jsDay === 6 ? 0 : jsDay + 1;
}

/**
 * بررسی آیا تاریخ تعطیل رسمی است
 */
function isHoliday(date: Date, holidays: string[]): boolean {
  const dateStr = date.toISOString().split("T")[0];
  return holidays.includes(dateStr);
}

/**
 * بررسی آیا الان زمان مجاز تماس است
 */
export function isCallAllowed(
  date: Date = new Date(),
  config: CallWindowConfig = DEFAULT_CALL_WINDOW
): CallWindowCheckResult {
  const tehranTime = getTehranTime(date);
  const persianDay = getPersianDayOfWeek(tehranTime);
  const currentHour = tehranTime.getHours();
  const currentMinute = tehranTime.getMinutes();
  const currentTimeMinutes = currentHour * 60 + currentMinute;

  const currentDay = PERSIAN_DAYS[tehranTime.getDay()];

  // بررسی تعطیلات رسمی
  if (isHoliday(tehranTime, config.holidays)) {
    return {
      isAllowed: false,
      reason: "امروز تعطیل رسمی است",
      currentTime: tehranTime,
      currentDay,
      nextAllowedTime: getNextAllowedTime(tehranTime, config),
    };
  }

  // جمعه (روز 5 در جاوااسکریپت)
  if (tehranTime.getDay() === 5) {
    if (!config.fridayEnabled) {
      return {
        isAllowed: false,
        reason: "جمعه تماس مجاز نیست",
        currentTime: tehranTime,
        currentDay,
        nextAllowedTime: getNextAllowedTime(tehranTime, config),
      };
    }
  }

  // پنج‌شنبه (روز 4 در جاوااسکریپت)
  if (tehranTime.getDay() === 4) {
    const startMinutes = config.thursday.start.hour * 60 + config.thursday.start.minute;
    const endMinutes = config.thursday.end.hour * 60 + config.thursday.end.minute;

    const windowStart = new Date(tehranTime);
    windowStart.setHours(config.thursday.start.hour, config.thursday.start.minute, 0, 0);

    const windowEnd = new Date(tehranTime);
    windowEnd.setHours(config.thursday.end.hour, config.thursday.end.minute, 0, 0);

    if (currentTimeMinutes < startMinutes) {
      return {
        isAllowed: false,
        reason: `تماس پنجشنبه از ساعت ${config.thursday.start.hour}:${String(config.thursday.start.minute).padStart(2, "0")} شروع می‌شود`,
        currentTime: tehranTime,
        currentDay,
        windowStart,
        windowEnd,
        nextAllowedTime: windowStart,
      };
    }

    if (currentTimeMinutes >= endMinutes) {
      return {
        isAllowed: false,
        reason: `ساعت کاری پنجشنبه تا ${config.thursday.end.hour}:${String(config.thursday.end.minute).padStart(2, "0")} است`,
        currentTime: tehranTime,
        currentDay,
        windowStart,
        windowEnd,
        nextAllowedTime: getNextAllowedTime(tehranTime, config),
      };
    }

    return {
      isAllowed: true,
      currentTime: tehranTime,
      currentDay,
      windowStart,
      windowEnd,
    };
  }

  // شنبه تا چهارشنبه
  const startMinutes = config.regularDays.start.hour * 60 + config.regularDays.start.minute;
  const endMinutes = config.regularDays.end.hour * 60 + config.regularDays.end.minute;

  const windowStart = new Date(tehranTime);
  windowStart.setHours(config.regularDays.start.hour, config.regularDays.start.minute, 0, 0);

  const windowEnd = new Date(tehranTime);
  windowEnd.setHours(config.regularDays.end.hour, config.regularDays.end.minute, 0, 0);

  if (currentTimeMinutes < startMinutes) {
    return {
      isAllowed: false,
      reason: `تماس از ساعت ${config.regularDays.start.hour}:${String(config.regularDays.start.minute).padStart(2, "0")} شروع می‌شود`,
      currentTime: tehranTime,
      currentDay,
      windowStart,
      windowEnd,
      nextAllowedTime: windowStart,
    };
  }

  if (currentTimeMinutes >= endMinutes) {
    return {
      isAllowed: false,
      reason: `ساعت کاری تا ${config.regularDays.end.hour}:${String(config.regularDays.end.minute).padStart(2, "0")} است`,
      currentTime: tehranTime,
      currentDay,
      windowStart,
      windowEnd,
      nextAllowedTime: getNextAllowedTime(tehranTime, config),
    };
  }

  return {
    isAllowed: true,
    currentTime: tehranTime,
    currentDay,
    windowStart,
    windowEnd,
  };
}

/**
 * محاسبه زمان بعدی مجاز تماس
 */
function getNextAllowedTime(
  fromDate: Date,
  config: CallWindowConfig
): Date {
  const result = new Date(fromDate);

  // حداکثر ۷ روز جستجو
  for (let i = 0; i < 7; i++) {
    result.setDate(result.getDate() + 1);
    result.setHours(config.regularDays.start.hour, config.regularDays.start.minute, 0, 0);

    // بررسی تعطیلات
    if (isHoliday(result, config.holidays)) {
      continue;
    }

    // جمعه
    if (result.getDay() === 5 && !config.fridayEnabled) {
      continue;
    }

    // پنج‌شنبه
    if (result.getDay() === 4) {
      result.setHours(config.thursday.start.hour, config.thursday.start.minute, 0, 0);
    }

    return result;
  }

  return result;
}

/**
 * دریافت زمان باقی‌مانده تا پایان ساعت کاری
 */
export function getRemainingCallTime(
  date: Date = new Date(),
  config: CallWindowConfig = DEFAULT_CALL_WINDOW
): { minutes: number; seconds: number } | null {
  const check = isCallAllowed(date, config);

  if (!check.isAllowed || !check.windowEnd) {
    return null;
  }

  const diff = check.windowEnd.getTime() - check.currentTime.getTime();
  const totalSeconds = Math.floor(diff / 1000);

  return {
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * فرمت ساعت به فارسی
 */
export function formatPersianTime(date: Date): string {
  const tehranTime = getTehranTime(date);
  const hours = tehranTime.getHours();
  const minutes = tehranTime.getMinutes();
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

/**
 * دریافت وضعیت ساعت کاری برای نمایش در UI
 */
export function getCallWindowStatus(
  config: CallWindowConfig = DEFAULT_CALL_WINDOW
): {
  isOpen: boolean;
  message: string;
  nextOpenTime?: string;
  todaySchedule?: string;
} {
  const check = isCallAllowed(new Date(), config);

  if (check.isAllowed) {
    const remaining = getRemainingCallTime(new Date(), config);
    return {
      isOpen: true,
      message: `ساعت کاری - ${remaining?.minutes} دقیقه تا پایان`,
      todaySchedule: check.windowStart && check.windowEnd
        ? `${formatPersianTime(check.windowStart)} تا ${formatPersianTime(check.windowEnd)}`
        : undefined,
    };
  }

  return {
    isOpen: false,
    message: check.reason || "خارج از ساعت کاری",
    nextOpenTime: check.nextAllowedTime
      ? `${PERSIAN_DAYS[check.nextAllowedTime.getDay()]} ${formatPersianTime(check.nextAllowedTime)}`
      : undefined,
  };
}
