const getStorageKey = (applicationNo) =>
  `assessmentTenementProgress:${applicationNo}`;

export const getAssessmentTenementProgress = (applicationNo) => {
  if (!applicationNo || typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(getStorageKey(applicationNo));
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveAssessmentTenementProgress = (
  applicationNo,
  tenementNumber,
  transactionId,
) => {
  if (!applicationNo || !tenementNumber || !transactionId) return;
  const progress = getAssessmentTenementProgress(applicationNo).filter(
    (item) => Number(item.tenementNumber) !== Number(tenementNumber),
  );
  progress.push({
    tenementNumber: Number(tenementNumber),
    transactionId: String(transactionId),
    saved: true,
  });
  window.localStorage.setItem(getStorageKey(applicationNo), JSON.stringify(progress));
};

export const areAllAssessmentTenementsSaved = (progress, count) => {
  const expectedCount = Number(count);
  if (!Number.isInteger(expectedCount) || expectedCount < 1) return false;
  const savedNumbers = new Set(
    (progress || [])
      .filter((item) => item.saved && item.transactionId)
      .map((item) => Number(item.tenementNumber)),
  );
  return Array.from({ length: expectedCount }, (_, index) => index + 1).every(
    (number) => savedNumbers.has(number),
  );
};

const tenementNamesKey = (applicationNo) => `tenementNames:${applicationNo}`;

const joinNameParts = (parts, separator) =>
  parts.map((part) => String(part || "").trim()).filter(Boolean).join(separator);

export const getTenementNames = (applicationNo) => {
  try {
    return JSON.parse(localStorage.getItem(tenementNamesKey(applicationNo))) || {};
  } catch {
    return {};
  }
};

export const saveTenementNames = (applicationNo, tenementNumber, values) => {
  const names = getTenementNames(applicationNo);
  names[Number(tenementNumber)] = {
    ownerName:
      joinNameParts([values.engFirstOwnerName, values.engMiddleOwnerName, values.engLastOwnerName], " ") ||
      joinNameParts([values.marFirstOwnerName, values.marMiddleOwnerName, values.marLastOwnerName], " "),
    propertyName: joinNameParts(
      [values.flatNo, values.wingName, values.towerName, values.buildingNo, values.societyName], ", "),
  };
  try {
    localStorage.setItem(tenementNamesKey(applicationNo), JSON.stringify(names));
  } catch {
    // Storage full or blocked: submit must still continue
  }
};
