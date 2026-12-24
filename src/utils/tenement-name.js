// Owner and property names entered for each tenement, kept in this browser
const storageKey = (applicationNo) => `tenementNames:${applicationNo}`;

const joinText = (parts, separator) =>
  parts.map((part) => String(part || "").trim()).filter(Boolean).join(separator);

export const getTenementNames = (applicationNo) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(applicationNo))) || {};
  } catch {
    return {};
  }
};

// values = formik values of the property submit page
export const saveTenementNames = (applicationNo, tenementNumber, values) => {
  const englishName = joinText(
    [values.engFirstOwnerName, values.engMiddleOwnerName, values.engLastOwnerName], " ");
  const marathiName = joinText(
    [values.marFirstOwnerName, values.marMiddleOwnerName, values.marLastOwnerName], " ");

  const names = getTenementNames(applicationNo);
  names[Number(tenementNumber)] = {
    ownerName: englishName || marathiName,
    propertyName: joinText(
      [values.flatNo, values.wingName, values.towerName, values.buildingNo, values.societyName], ", "),
  };

  try {
    localStorage.setItem(storageKey(applicationNo), JSON.stringify(names));
  } catch {
    // Storage full or blocked: submit must still continue
  }
};