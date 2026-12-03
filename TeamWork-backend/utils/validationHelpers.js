const ISO_DATE_TIME_REGEX =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-](\d{2}):(\d{2})))?$/;

const sendValidationError = (res, message) =>
    res.status(400).json({
        success: false,
        message
    });

const isPlainObject = (value) =>
    Boolean(value) && typeof value === "object" && !Array.isArray(value);

const hasOnlyAllowedFields = (body, allowedFields) =>
    Object.keys(body).every((key) => allowedFields.includes(key));

const isValidCalendarDate = (year, month, day) => {
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }

    // Verify Date.UTC does not roll over impossible dates like 2026-02-31.
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    return (
        utcDate.getUTCFullYear() === year &&
        utcDate.getUTCMonth() === month - 1 &&
        utcDate.getUTCDate() === day
    );
};

/**
 * Validate ISO-8601 YYYY-MM-DD dates and timezone-aware ISO datetimes without rollover.
 */
const parseAndValidateIsoDate = (value) => {
    if (typeof value !== "string") {
        return null;
    }

    const trimmed = value.trim();
    const match = ISO_DATE_TIME_REGEX.exec(trimmed);
    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (!isValidCalendarDate(year, month, day)) {
        return null;
    }

    if (match[4] !== undefined) {
        const hour = Number(match[4]);
        const minute = Number(match[5]);
        const second = match[6] !== undefined ? Number(match[6]) : 0;

        if (hour > 23 || minute > 59 || second > 59) {
            return null;
        }

        if (match[7] !== undefined) {
            const offsetHour = Number(match[7]);
            const offsetMinute = Number(match[8]);
            if (offsetHour > 23 || offsetMinute > 59) {
                return null;
            }
        }
    }

    if (Number.isNaN(new Date(trimmed).getTime())) {
        return null;
    }

    return trimmed;
};

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isPositiveIntegerInput = (value) => {
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) {
            return false;
        }
        return Number(trimmed) >= 1;
    }

    return Number.isInteger(value) && value >= 1;
};

module.exports = {
    sendValidationError,
    isPlainObject,
    hasOnlyAllowedFields,
    isValidCalendarDate,
    parseAndValidateIsoDate,
    escapeRegex,
    isPositiveIntegerInput
};
