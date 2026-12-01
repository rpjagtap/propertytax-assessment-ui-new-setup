import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  getAllZone,
  getPropertyDetailsForTransfer,
  submitConcessionApplication,
} from "../../services/assessment-services";

// Replace this with the affidavit's URL exposed by your server (not its disk path).
const AFFIDAVIT_URL = "/Docs/AFFIDAVIT_MAHILA.pdf";
// const AFFIDAVIT_URL = "/E/AFFIDAVIT_MAHILA.pdf";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalizePropertyCode = (value) => String(value ?? "").trim().toLowerCase().replace(/\.0+$/, "").replace(/\s+/g, "");
const REQUIRED_DOCUMENTS = [
  { id: 1, name: "Aadhaar Card" },
  { id: 2, name: "PAN Card" },
  { id: 3, name: "Self-declaration Affidavit" },
];
const formatValue = (value) => (value === null || value === undefined || value === "" ? "—" : value);
const formatDecimalValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(1) : value;
};
const normalizePropertyDetails = (details, requestedCode) => {
  const propertyDetails = details?.data || details;
  if (!propertyDetails || typeof propertyDetails !== "object") return propertyDetails;
  return {
    ...propertyDetails,
    propertyCode: propertyDetails.propertyCode || propertyDetails.propertycode || propertyDetails.propertyNo || requestedCode,
  };
};
const isResidentialProperty = (property) => {
  const primaryUseType = property?.finalUseType || property?.useType;
  if (typeof primaryUseType === "string" && primaryUseType.trim()) {
    return primaryUseType.trim() === "निवासी";
  }
  const rowUseTypes = Array.isArray(property?.propertyDetailsROLst)
    ? property.propertyDetailsROLst.map((row) => row?.useTypeName || row?.useType)
      .filter((value) => typeof value === "string" && value.trim())
    : [];
  return rowUseTypes.length > 0 && rowUseTypes.every((value) => value.trim() === "निवासी");
};
const RESIDENTIAL_ONLY_MESSAGE = "Women concession is available only for residential properties (निवासी). This property cannot be added.";
const getNestedTotal = (property, field, ...fallbackFields) => {
  const rows = property?.propertyDetailsROLst;
  if (Array.isArray(rows) && rows.length) {
    const aliases = field === "ratableValue" ? ["ratableValue", "rateableValue", "rVValue"] : ["area", "totalArea", "propertyArea", "builtUpArea"];
    const values = rows.map((row) => aliases.map((key) => row?.[key]).find((value) => value !== null && value !== undefined && value !== ""));
    if (values.some((value) => value !== undefined)) return values.reduce((sum, value) => sum + (Number(value) || 0), 0);
  }
  const keys = field === "ratableValue"
    ? [...fallbackFields, "ratableValueSum", "rateableValueSum", "ratableValuesum", "totalRatableValue"]
    : [...fallbackFields, "totalArea", "areaSum", "totalAreaSum", "propertyArea", "builtUpArea"];
  return keys.map((key) => property?.[key]).find((value) => value !== null && value !== undefined && value !== "");
};

export default function WomenConcessionApplication({ onBack }) {
  const [searchParams] = useSearchParams();
  const propertyCode = searchParams.get("propertyCode") || "";
  const [step, setStep] = useState(1);
  const [property, setProperty] = useState(null);
  const [affidavitProperties, setAffidavitProperties] = useState([]);
  const [additionalPropertyCode, setAdditionalPropertyCode] = useState("");
  const [showPropertyLookup, setShowPropertyLookup] = useState(false);
  const [fetchingAdditionalProperty, setFetchingAdditionalProperty] = useState(false);
  const [zones, setZones] = useState([]);
  const [email, setEmail] = useState("");
  const [affidavitAge, setAffidavitAge] = useState("");
  const [affidavitMode, setAffidavitMode] = useState("upload");
  const affidavitRef = useRef(null);
  const [digitalSignature, setDigitalSignature] = useState("");
  const [documents, setDocuments] = useState(() =>
    REQUIRED_DOCUMENTS.map((document) => ({ ...document, file: null, documentBase64: "", previewUrl: "" }))
  );
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [applicationNumber, setApplicationNumber] = useState("");
  const [applicationSummary, setApplicationSummary] = useState(null);

  useEffect(() => {
    let active = true;
    if (!propertyCode) {
      setError("Property code is missing from the page URL.");
      return () => { active = false; };
    }
    setLoading(true);
    setError("");
    getPropertyDetailsForTransfer({ propertyCode: propertyCode.trim() })
      .then((response) => {
        if (active) {
          const details = normalizePropertyDetails(response, propertyCode.trim());
          setProperty(details);
          setAffidavitProperties(details ? [details] : []);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError?.response?.data?.message || "Could not load property details. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [propertyCode]);

  useEffect(() => {
    let active = true;
    getAllZone().then((result) => {
      if (active && Array.isArray(result)) setZones(result);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const zoneName = property?.zoneName || property?.zone ||
    zones.find((zone) => String(zone.value ?? zone.zoneKey ?? zone.key) === String(property?.zoneKey))?.label ||
    zones.find((zone) => String(zone.value ?? zone.zoneKey ?? zone.key) === String(property?.zoneKey))?.zoneName;
  const propertyIsResidential = property ? isResidentialProperty(property) : false;
  const continueToDocuments = (event) => {
    event.preventDefault();
    if (!property) return;
    if (!isResidentialProperty(property)) {
      setError(RESIDENTIAL_ONLY_MESSAGE);
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Enter a valid email address to continue.");
      return;
    }
    setError("");
    setStep(2);
  };

  const fetchAdditionalProperty = async () => {
    const requestedCode = additionalPropertyCode.trim();
    if (!requestedCode) {
      setError("Enter the property code to fetch its details.");
      return;
    }
    const normalizedRequestedCode = normalizePropertyCode(requestedCode);
    if (affidavitProperties.some((item) => normalizePropertyCode(item.propertyCode) === normalizedRequestedCode) ||
      normalizePropertyCode(property?.propertyCode || propertyCode) === normalizedRequestedCode) {
      setError("This property is already included in the affidavit.");
      return;
    }
    setFetchingAdditionalProperty(true);
    setError("");
    try {
      const response = await getPropertyDetailsForTransfer({ propertyCode: requestedCode });
      const details = normalizePropertyDetails(response, requestedCode);
      if (!details || typeof details !== "object" || !(details.propertyCode || details.propertyName || details.propertyDetailsROLst)) {
        throw new Error("No property details were found for that property code.");
      }
      if (!isResidentialProperty(details)) throw new Error(RESIDENTIAL_ONLY_MESSAGE);
      const fetchedCode = normalizePropertyCode(details.propertyCode || requestedCode);
      if (affidavitProperties.some((item) => normalizePropertyCode(item.propertyCode) === fetchedCode) ||
        normalizePropertyCode(property?.propertyCode || propertyCode) === fetchedCode) {
        throw new Error("This property is already included in the affidavit.");
      }
      setAffidavitProperties((current) => [...current, details]);
      setAdditionalPropertyCode("");
    } catch (fetchError) {
      setError(fetchError?.response?.data?.message || fetchError?.message || "Could not fetch property details. Please try again.");
    } finally {
      setFetchingAdditionalProperty(false);
    }
  };

  const selectFile = (index, event) => {
    const selected = event.target.files?.[0];
    setError("");
    setUploadSuccess("");
    if (!selected) return;
    if (selected.type !== "application/pdf" && !selected.name.toLowerCase().endsWith(".pdf")) {
      setDocuments((current) => current.map((document, row) => row === index
        ? { ...document, file: null, documentBase64: "", previewUrl: "" }
        : document));
      setError(`Please select ${REQUIRED_DOCUMENTS[index].name} as a PDF.`);
      event.target.value = "";
      return;
    }
    setDocuments((current) => current.map((document, row) => row === index
      ? { ...document, file: selected, documentBase64: "", previewUrl: "" }
      : document));
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const documentBase64 = dataUrl.includes(",")
        ? dataUrl.slice(dataUrl.indexOf(",") + 1)
        : dataUrl;
      if (!documentBase64.startsWith("JVBER") || documentBase64.length < 100) {
        setDocuments((current) => current.map((document, row) => row === index
          ? { ...document, file: null, documentBase64: "", previewUrl: "" }
          : document));
        setError(`${REQUIRED_DOCUMENTS[index].name} does not appear to be a valid PDF. Please choose the scanned PDF and try again.`);
        return;
      }
      setDocuments((current) => current.map((document, row) => row === index
        ? { ...document, documentBase64, previewUrl: dataUrl }
        : document));
      setError("");
      setUploadSuccess(`${REQUIRED_DOCUMENTS[index].name}: File uploaded successfully.`);
    };
    reader.onerror = () => {
      setDocuments((current) => current.map((document, row) => row === index
        ? { ...document, file: null, documentBase64: "", previewUrl: "" }
        : document));
      setError("Could not read the selected PDF. Please choose it again.");
    };
    reader.readAsDataURL(selected);
  };

  const selectDigitalSignature = (event) => {
    const selected = event.target.files?.[0];
    setDigitalSignature("");
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setError("Choose a signature image file (PNG, JPG, or GIF).");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDigitalSignature(typeof reader.result === "string" ? reader.result : "");
      setError("");
    };
    reader.onerror = () => setError("Could not read the signature image. Please choose it again.");
    reader.readAsDataURL(selected);
  };

  const requiredUploadDocuments = documents.filter((document) => affidavitMode === "digital" ? document.id !== 3 : true);
  const allDocumentsReady = requiredUploadDocuments.every((document) => document.documentBase64);
  const createDigitalAffidavit = async () => {
    if (!affidavitRef.current) throw new Error("Could not prepare the digital affidavit. Please try again.");
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = await html2canvas(affidavitRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const pdf = new jsPDF("p", "mm", "a4");
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, 210, 297);
    return pdf.output("datauristring").split(",")[1];
  };

  const startApplication = async () => {
    if (!allDocumentsReady || !consent) return;
    if (affidavitMode === "digital" && !affidavitAge.trim()) {
      setError("Enter the applicant’s age for the digital affidavit.");
      return;
    }
    if (affidavitMode === "digital" && !digitalSignature) {
      setError("Upload your digital signature image to continue.");
      return;
    }
    if (!isResidentialProperty(property) || affidavitProperties.some((item) => !isResidentialProperty(item))) {
      setError(RESIDENTIAL_ONLY_MESSAGE);
      return;
    }
    const upicId = property?.upicId || property?.UPICId || property?.upicID || property?.UPICID || "";
    setLoading(true);
    setError("");
    try {
      const digitalAffidavitBase64 = affidavitMode === "digital" ? await createDigitalAffidavit() : "";
      const response = await submitConcessionApplication({
        concessionName: "Women",
        propertyCode: property?.propertyCode || propertyCode,
        propertyName: property?.propertyName || property?.ownerName || "",
        // applicantMobile: property?.propertyMobileNo || property?.mobileNo || "",
        // applicantEmail: email.trim(),
        propertyAddress: property?.propertyAddress || "",
        upicId: property?.upicId || property?.UPICId || property?.upicID || property?.UPICID || "",
        finalUseType: property?.finalUseType || property?.useType || "",
        zoneKey: property?.zoneKey || "",
        gatKey: property?.gatKey || "",
        lstDocVOs: documents.filter((document) => affidavitMode === "digital" ? document.id !== 3 : true).map((document) => ({
          documentId: document.id,
          documentURLbase64: document.documentBase64,
        })).concat(affidavitMode === "digital" ? [{ documentId: 3, documentURLbase64: digitalAffidavitBase64 }] : []),
      });
      const result = response?.data || response;
      const responseMessage = typeof result === "string"
        ? result
        : result?.message || result?.responseMessage || response?.message || "";
      const number = result?.applicationNo || result?.applicationNumber || result?.applicationId ||
        result?.applicationID || result?.applicationid || result?.appId ||
        result?.application?.applicationNo || result?.application?.applicationNumber ||
        responseMessage.match(/\bPC\d+\b/i)?.[0];
      if (!number) {
        throw new Error(responseMessage || "The application was submitted, but no application number was returned.");
      }
      setApplicationNumber(String(number));
      setApplicationSummary({
        srNo: result?.srNo || result?.SRNO || result?.srno || result?.serialNo || "—",
        propertyCode: result?.propertyCode || property?.propertyCode || propertyCode,
        propertyName: result?.propertyName || property?.propertyName || property?.ownerName || "—",
        applicationId: number,
        mobileNumber: result?.mobileNumber || result?.applicantMobile || property?.propertyMobileNo || property?.mobileNo || "—",
        concessionName: result?.concessionName || "Women",
        status: "Zonal Officer Pending",
      });
    } catch (submitError) {
      setError(
        submitError?.response?.data?.message || submitError?.message ||
        "Could not submit the application. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="cca-women-flow" aria-label="Women concession application">
      <div className="cca-bar">
        <div>
          <div className="cca-bar-mr">महिला सवलत योजनेसाठी अर्ज</div>
          <div className="cca-bar-en">{applicationNumber ? "Application Confirmation" : `Women Concession Application · Step ${step} of 2`}</div>
        </div>
        <button type="button" className="cca-back" aria-label="Back" onClick={applicationNumber ? onBack : step === 2 ? () => setStep(1) : onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      </div>

      {error && (
        <div className="cca-flow-alert-backdrop">
          <div className="cca-flow-alert-dialog" role="alertdialog" aria-modal="true" aria-label="Application alert">
            <button type="button" className="cca-flow-alert-close" aria-label="Close alert" onClick={() => setError("")}>×</button>
            <p>{error}</p>
          </div>
        </div>
      )}
      {uploadSuccess && <div className="cca-flow-success" role="status">{uploadSuccess}</div>}
      {loading && <p className="cca-flow-status" role="status">{property ? "Submitting your application…" : "Loading property details…"}</p>}

      {applicationNumber ? (
        <div className="cca-result-screen">
          <p className="cca-result-success-message">
            Your application for Women concession has been successfully submitted. Your application number is <strong>{applicationNumber}</strong>.
          </p>
          <div className="cca-result-strip" aria-hidden="true" />
          <p className="cca-result-tip">Please keep your application number for future reference. You can track the application status using the details below.</p>
          <div className="cca-result-table-wrap">
            <table className="cca-result-table">
              <thead>
                <tr>
                  <th>SR No.</th>
                  <th>Application ID</th>
                  <th>Property Code</th>
                  <th>Property Name</th>
                  <th>Mobile Number</th>
                  <th>Concession Name</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{applicationSummary?.srNo}</td>
                  <td>{applicationSummary?.applicationId}</td>
                  <td>{applicationSummary?.propertyCode}</td>
                  <td>{applicationSummary?.propertyName}</td>
                  <td>{applicationSummary?.mobileNumber}</td>
                  <td>{applicationSummary?.concessionName}</td>
                  <td><span className="cca-result-status">{applicationSummary?.status}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="cca-flow-actions">
            <button type="button" className="cca-flow-primary" onClick={onBack}>Done</button>
          </div>
        </div>
      ) : <>
      {step === 1 && (
        <form className="cca-flow-panel" onSubmit={continueToDocuments}>
          <h2>Property and applicant details</h2>
          <div className="cca-property-grid">
            <Detail label="Property Code" value={property?.propertyCode || propertyCode} />
            <Detail label="Property Name" value={property?.propertyName || property?.ownerName} />
            <Detail label="Property Address" value={property?.propertyAddress} />
            <Detail label="Zone" value={zoneName} />
            <Detail label="Area" value={formatDecimalValue(getNestedTotal(property, "area", "totalArea", "area"))} />
            <Detail label="Rateable Value" value={formatDecimalValue(getNestedTotal(property, "ratableValue", "ratableValue", "rateableValue"))} />
            <Detail label="Use Type" value={property?.finalUseType || property?.useType} />
            <Detail label="Mobile Number" value={property?.propertyMobileNo || property?.mobileNo} />
          </div>
          <label className="cca-flow-field cca-exserviceman-email">
            Email address <span aria-hidden="true">*</span>
            <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" disabled={!propertyIsResidential} />
            {property && !propertyIsResidential && <span className="cca-residential-eligibility-alert" role="alert">
              महिला सवलत फक्त निवासी मिळकतींसाठी उपलब्ध आहे. या मिळकतीसाठी अर्ज करता येणार नाही.
              <br />Women’s concession is available only for residential properties (निवासी). This property is not eligible.
            </span>}
          </label>
          <div className="cca-flow-actions">
            <button type="button" className="cca-flow-secondary" onClick={onBack} disabled={Boolean(property && !propertyIsResidential)}>Cancel</button>
            <button type="submit" className="cca-flow-primary" disabled={!property || loading || !propertyIsResidential}>Next</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="cca-flow-panel">
          <h2>Required documents</h2>
          <p className="cca-flow-instructions">Upload a signed affidavit or complete the digital affidavit below. Aadhaar and PAN card PDFs are required for either option.</p>
          <div className="cca-affidavit-mode" role="radiogroup" aria-label="Choose affidavit method">
            <label><input type="radio" name="women-affidavit-mode" checked={affidavitMode === "upload"} onChange={() => setAffidavitMode("upload")} /> Upload signed affidavit</label>
            <label><input type="radio" name="women-affidavit-mode" checked={affidavitMode === "digital"} onChange={() => setAffidavitMode("digital")} /> Digital affidavit</label>
          </div>
          {affidavitMode === "upload" && <a className="cca-affidavit-link" href={AFFIDAVIT_URL} target="_blank" rel="noreferrer">
            <DownloadIcon />
            <span><strong>महिला सवलत योजनेकरिता स्वयंघोषित प्रतिज्ञापत्र</strong><small>Download affidavit form</small></span>
          </a>}
          {affidavitMode === "digital" && (
            <>
            <label className="cca-flow-field cca-digital-affidavit-age">
              Applicant age <span aria-hidden="true">*</span>
              <input type="number" min="1" max="120" required value={affidavitAge} onChange={(event) => setAffidavitAge(event.target.value)} placeholder="Enter age in years" />
            </label>
            <label className="cca-flow-field">
              Digital signature image <span aria-hidden="true">*</span>
              <input className="cca-signature-file-input" type="file" accept="image/*" required={affidavitMode === "digital"} aria-label="Upload required digital signature image" onChange={selectDigitalSignature} />
              {digitalSignature && <small className="cca-signature-uploaded">Signature image uploaded</small>}
            </label>
            <section ref={affidavitRef} className="cca-digital-affidavit" aria-label="Digital affidavit preview">
              <h3>प्रतिज्ञापत्र</h3>
              <p>मी श्रीमती <strong>{property?.propertyName || property?.ownerName || "________________"}</strong> वय वर्ष <strong>{affidavitAge || "______"}</strong> रा. <strong>{property?.propertyAddress || "________________"}</strong></p>
              <p>सदर प्रतिज्ञापत्र लिहून देते की, पिंपरी चिंचवड महानगरपालिका हद्दीत खालील नमूद केलेप्रमाणे ठिकाणी माझ्या नावे खासगी मिळकत/मिळकती आहेत. या मिळकतीची मनपा कराची नोंद आहे.</p>
              <table className="cca-digital-affidavit-table">
                <thead><tr><th>अ.क्र.</th><th>मिळकत क्रमांक</th><th>मालकाचे नाव</th><th>मिळकतीचे विवरण</th><th>क्षेत्रफळ</th></tr></thead>
                <tbody>{affidavitProperties.map((affidavitProperty, index) => (
                  <tr key={affidavitProperty.propertyCode || index}>
                    <td>1.{index + 1}</td>
                    <td>{affidavitProperty?.propertyCode || (index === 0 ? propertyCode : "—")}</td>
                    <td>{affidavitProperty?.propertyName || affidavitProperty?.ownerName || "—"}</td>
                    <td>{affidavitProperty?.finalUseType || affidavitProperty?.useType || "—"}</td>
                    <td>{formatDecimalValue(getNestedTotal(affidavitProperty, "area", "totalArea", "area"))}</td>
                  </tr>
                ))}</tbody>
              </table>
              <div className="cca-property-lookup" data-html2canvas-ignore="true">
                {!showPropertyLookup ? (
                  <button type="button" className="cca-flow-secondary" onClick={() => setShowPropertyLookup(true)}>Fetch &amp; Add Property</button>
                ) : (
                  <>
                    <label className="cca-flow-field">
                      Property code
                      <input value={additionalPropertyCode} onChange={(event) => setAdditionalPropertyCode(event.target.value)} placeholder="Enter another property code" />
                    </label>
                    <div className="cca-property-lookup-actions">
                      <button type="button" className="cca-flow-primary" disabled={fetchingAdditionalProperty} onClick={fetchAdditionalProperty}>
                        {fetchingAdditionalProperty ? "Fetching…" : "Fetch & Add"}
                      </button>
                      <button type="button" className="cca-flow-secondary" disabled={fetchingAdditionalProperty} onClick={() => { setShowPropertyLookup(false); setAdditionalPropertyCode(""); }}>Cancel</button>
                    </div>
                    {affidavitProperties.length > 1 && <p className="cca-affidavit-one-property-note">{affidavitProperties.length} properties are included in the affidavit.</p>}
                  </>
                )}
              </div>
              <p>महानगरपालिकेने महिलांचे नावे असलेल्या एका एका रहिवासी मिळकतीस सामान्य करात ३०% सूट देणे ठरले आहे. वरील नमूद मिळकतीची मिळकत क्रमांक <strong>{property?.propertyCode || propertyCode || "________________"}</strong></p>
              <p>पत्ता <strong>{property?.propertyAddress || "________________"}</strong> या ठिकाणी मिळकतीची मनपा धोरणानुसार सामान्य करात सूट मिळविण्यासाठी मी अर्ज केला आहे.</p>
              <p>मिळकत क्रमांक <strong>{property?.propertyCode || propertyCode || "________________"}</strong> व्यतिरिक्त इतर कोणत्याही ठिकाणी मिळकतीत मी महानगरपालिकेच्या मालमत्ता करातील सवलतीचा लाभ घेतलेली नाही अथवा लाभ घेत नाही. याकामी मी प्रतिज्ञापत्र सादर करत आहे. वरील दिलेली माहिती संपूर्णपणे सत्य व बरोबर आहे.</p>
              <p>वरील मजकूर खोटे अगर असत्य असल्याचे आढळून आल्यास मी भा.दं.वि. कलम १९९(२), १९९ व २०० अन्वये कायदेशीर कारवाईस पात्र राहील याची मला जाणीव आहे. याकरिता मी वरील मजकुराचे सत्यतेकरिता या प्रतिज्ञापत्रावर सही केली आहे.</p>
              <div className="cca-digital-affidavit-signature">
                <span><strong>दिनांक -</strong> {new Date().toLocaleDateString("en-IN")}</span>
                <span><strong>ठिकाण -</strong> पिंपरी चिंचवड</span>
                <div className="cca-digital-affidavit-signature-sign">
                  <strong>सही -</strong>
                  {digitalSignature && <img className="cca-digital-affidavit-signature-image" src={digitalSignature} alt="Applicant digital signature" />}
                </div>
                <div className="cca-digital-affidavit-applicant-block">
                  <strong className="cca-digital-affidavit-applicant">श्रीमती {property?.propertyName || property?.ownerName || "________________"}</strong>
                  <p className="cca-digital-affidavit-signoff">प्रतिज्ञापत्र करणारे</p>
                </div>
              </div>
            </section>
            </>
          )}
          <div className="cca-doc-table-wrap">
            <table className="cca-doc-table">
              <thead><tr><th>Sr. No.</th><th>Document Name</th><th>Choose PDF</th></tr></thead>
              <tbody>{documents.map((document, index) => (
                <tr key={document.id}>
                  <td>{index + 1}</td>
                  <td>{document.name}<span className="cca-required-mark"> *</span></td>
                  <td>
                    {affidavitMode === "digital" && document.id === 3
                      ? <span>Digital affidavit PDF is generated and attached when you submit.</span>
                      : <input type="file" accept="application/pdf,.pdf" aria-label={`Choose ${document.name} PDF`} onChange={(event) => selectFile(index, event)} />}
                    {document.previewUrl && (
                      <div className="cca-document-preview">
                        <iframe
                          src={`${document.previewUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                          title={`${document.name} PDF thumbnail`}
                        />
                        <span>{document.file?.name}</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {affidavitMode === "digital" && <p className="cca-digital-consent-note">Check the declaration box below to confirm these details and submit your digital affidavit with the application.</p>}
          <label className="cca-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>मी दिलेली माहिती खरी व अचूक असल्याची खात्री देते.</span>
          </label>
          <div className="cca-flow-actions">
            <button type="button" className="cca-flow-secondary" onClick={() => setStep(1)}>Back</button>
            <button type="button" className="cca-flow-primary" disabled={!allDocumentsReady || !consent || (affidavitMode === "digital" && (!digitalSignature || !affidavitAge.trim())) || loading} onClick={startApplication}>
              {loading ? "Submitting…" : "Submit Application"}
            </button>
          </div>
        </div>
      )}
      </>}
    </section>
  );
}

function Detail({ label, value }) {
  return <div className="cca-property-detail"><span>{label}</span><strong>{formatValue(value)}</strong></div>;
}

function DownloadIcon() {
  return <svg className="cca-download-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" /></svg>;
}
