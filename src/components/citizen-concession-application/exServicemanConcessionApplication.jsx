import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getAllZone,
  getPropertyDetailsForTransfer,
  submitConcessionApplication,
} from "../../services/assessment-services";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQUIRED_DOCUMENTS = [{ id: 1, name: "Ex-servicemen Certificate" }];
const EX_SERVICEMAN_OPTIONS = [
  "संरक्षण दलातील शौर्य पदक धारक",
  "अविवाहित शहीद सैनिकांचे नामनिर्देशित मालमत्ता",
  "माजी सैनिक व सैनिक विधवा / पत्नी",
];
const formatValue = (value) => (value === null || value === undefined || value === "" ? "—" : value);
const getRateableValue = (property) => {
  const propertyRows = property?.propertyDetailsROLst;
  if (Array.isArray(propertyRows) && propertyRows.length > 0) {
    return propertyRows.reduce((total, row) => total + (Number(row?.ratableValue ?? row?.rateableValue) || 0), 0);
  }
  return property?.ratableValue ?? property?.rateableValue;
};
const getPropertyArea = (property) => {
  const propertyRows = property?.propertyDetailsROLst;
  if (Array.isArray(propertyRows) && propertyRows.length > 0) {
    return propertyRows.reduce((total, row) => total + (Number(row?.area) || 0), 0);
  }
  return property?.totalArea ?? property?.area;
};
const formatDecimalValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(1) : value;
};

export default function ExServicemanConcessionApplication({ onBack }) {
  const [searchParams] = useSearchParams();
  const propertyCode = searchParams.get("propertyCode") || "";
  const [step, setStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState("");
  const [property, setProperty] = useState(null);
  const [zones, setZones] = useState([]);
  const [email, setEmail] = useState("");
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
      .then((details) => {
        if (active) setProperty(details);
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
    getAllZone()
      .then((result) => {
        if (active && Array.isArray(result)) setZones(result);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const zoneName = property?.zoneName || property?.zone ||
    zones.find((zone) => String(zone.value ?? zone.zoneKey ?? zone.key) === String(property?.zoneKey))?.label ||
    zones.find((zone) => String(zone.value ?? zone.zoneKey ?? zone.key) === String(property?.zoneKey))?.zoneName;

  const continueToDocuments = (event) => {
    event.preventDefault();
    if (!property) return;
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Enter a valid email address to continue.");
      return;
    }
    setError("");
    setStep(2);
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

  const allDocumentsReady = documents.every((document) => document.documentBase64);

  const startApplication = async () => {
    if (!allDocumentsReady || !consent) return;
    const upicId = property?.upicId || property?.UPICId || property?.upicID || property?.UPICID || "";
    setLoading(true);
    setError("");
    try {
      const response = await submitConcessionApplication({
        concessionName: "ExServiceMen",
        propertyCode: property?.propertyCode || propertyCode,
        propertyName: property?.propertyName || property?.ownerName || "",
        // applicantMobile: property?.propertyMobileNo || property?.mobileNo || "",
        // applicantEmail: email.trim(),
        propertyAddress: property?.propertyAddress || "",
        upicId: property?.upicId || property?.UPICId || property?.upicID || property?.UPICID || "",
        finalUseType: property?.finalUseType || property?.useType || "",
        zoneKey: property?.zoneKey || "",
        gatKey: property?.gatKey || "",
        lstDocVOs: documents.map((document) => ({
          documentId: document.id,
          documentURLbase64: document.documentBase64,
        })),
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
        concessionName: result?.concessionName || "ExServiceMen",
        status: "ZO-Pending",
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
    <section className="cca-exserviceman-flow" aria-label="Ex-servicemen concession application">
      <div className="cca-bar">
        <div>
          <div className="cca-bar-mr">माजी सैनिक सवलत योजनेसाठी अर्ज</div>
          <div className="cca-bar-en">{applicationNumber ? "Application Confirmation" : `ExServiceMen Concession Application · Step ${step + 1} of 3`}</div>
        </div>
        <button type="button" className="cca-back" aria-label="Back" onClick={applicationNumber ? onBack : step === 2 ? () => setStep(1) : step === 1 ? () => setStep(0) : onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      </div>

      {error && <div className="cca-flow-alert" role="alert">{error}</div>}
      {uploadSuccess && <div className="cca-flow-success" role="status">{uploadSuccess}</div>}
      {loading && <p className="cca-flow-status" role="status">{property ? "Submitting your application…" : "Loading property details…"}</p>}

      {applicationNumber ? (
        <div className="cca-result-screen">
          <p className="cca-result-success-message">
            Your application for Ex-servicemen concession has been successfully submitted. Your application number is <strong>{applicationNumber}</strong>.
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
      {step === 0 && (
        <form className="cca-flow-panel cca-exserviceman-options" onSubmit={(event) => { event.preventDefault(); if (selectedOption) setStep(1); }}>
          <h2>खालीलपैकी पर्याय निवडा</h2>
          <div className="cca-exserviceman-option-list">
            {EX_SERVICEMAN_OPTIONS.map((option) => (
              <label className="cca-exserviceman-option" key={option}>
                <span><span className="cca-exserviceman-arrow" aria-hidden="true">➤</span>{option}</span>
                <input type="radio" name="ex-serviceman-option" value={option} checked={selectedOption === option} onChange={() => setSelectedOption(option)} />
              </label>
            ))}
          </div>
          <div className="cca-flow-actions cca-exserviceman-option-actions">
            <button type="submit" className="cca-flow-primary" disabled={!selectedOption}>Next</button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form className="cca-flow-panel" onSubmit={continueToDocuments}>
          <h2>Property and applicant details</h2>
          <div className="cca-property-grid">
            <Detail label="Property Code" value={property?.propertyCode || propertyCode} />
            <Detail label="Property Name" value={property?.propertyName || property?.ownerName} />
            <Detail label="Property Address" value={property?.propertyAddress} />
            <Detail label="Zone" value={zoneName} />
            <Detail label="Area" value={formatDecimalValue(getPropertyArea(property))} />
            <Detail label="Rateable Value" value={formatDecimalValue(getRateableValue(property))} />
            <Detail label="Use Type" value={property?.finalUseType || property?.useType} />
            <Detail label="Mobile Number" value={property?.propertyMobileNo || property?.mobileNo} />
          </div>
          <label className="cca-flow-field cca-exserviceman-email">
            Email address <span aria-hidden="true">*</span>
            <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" />
          </label>
          <div className="cca-flow-actions">
            <button type="button" className="cca-flow-secondary" onClick={onBack}>Cancel</button>
            <button type="submit" className="cca-flow-primary" disabled={!property || loading}>Next</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="cca-flow-panel">
          <h2>Required documents</h2>
          <p className="cca-flow-instructions">Upload your Ex-servicemen Certificate as a PDF. The selected document will be checked and previewed before submission.</p>
          <div className="cca-doc-table-wrap">
            <table className="cca-doc-table">
              <thead><tr><th>Sr. No.</th><th>Document Name</th><th>Choose PDF</th></tr></thead>
              <tbody>{documents.map((document, index) => (
                <tr key={document.id}>
                  <td>{index + 1}</td>
                  <td>{document.name}<span className="cca-required-mark"> *</span></td>
                  <td>
                    <input type="file" accept="application/pdf,.pdf" aria-label={`Choose ${document.name} PDF`} onChange={(event) => selectFile(index, event)} />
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
          <label className="cca-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>मी दिलेली माहिती खरी व अचूक असल्याची खात्री देत आहे.</span>
          </label>
          <div className="cca-flow-actions">
            <button type="button" className="cca-flow-secondary" onClick={() => setStep(1)}>Back</button>
            <button type="button" className="cca-flow-primary" disabled={!allDocumentsReady || !consent || loading} onClick={startApplication}>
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

