import React, { useEffect, useState } from "react";
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from "@mui/material";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import PropertyTransactionDashboard from "./index";
import DashBoardContainer from "../layout/dashboard-container";
import { getAssessmentTenementProgress, getTenementNames } from "../../utils/assessment-tenement-progress";
import { getPendingTransactionAssessmentDetails } from "../../services/assessment-services";

/* ───────────── Constants ───────────── */

const APPLICATION_LIST_PATH = "/ProcessPropertyAssessmentApplication";

// Application fields copied into the "add property" page URL
const PREFILL_KEYS = [
  "propertyCode", "zoneKey", "gatKey", "surveyGatBlockNo",
  "societyName", "landmark", "village", "pincode",
];

// [label shown on screen, field name in application]. Empty fields are hidden.
const APPLICANT_FIELDS = [
  ["Property code", "propertyCode"],
  ["Applicant name", "applicantName"],
  ["Mobile number", "applicantMobile"],
  ["Email", "applicantEmail"],
  ["Assessment type", "assessmentType"],
  ["Society name", "societyName"],
  ["Number of tenements", "noOfTenaments"],
  ["Survey / Gat / Block No.", "surveyGatBlockNo"],
  ["Zone", "zoneName"],
  ["Gat", "gatName"],
  ["Village", "village"],
  ["Landmark", "landmark"],
  ["Pincode", "pincode"],
];

// These are objects/lists, so they get their own sections
const NESTED_PROPERTY_KEYS = [
  "ownerVO", "occupantVO", "addressVO", "propertyTransactionDetailsVO", "documentVOs",
];

// The application is kept here so this screen can be reopened from the notice page
const storageKey = (applicationNo) => `assessmentApplication:${applicationNo}`;

const headingSx = { color: "#1c2b27", fontSize: 18 };

/* ───────────── Helper functions ───────────── */

// Transaction type of the clicked record (1, 2, 11, ...)
const getTypeKey = (application) =>
  String(application.transactionTypeId ?? application.transactionTypeKey ?? "");

const hasValue = (value) =>
  value !== undefined && value !== null && String(value).trim() !== "";

// "applicantName" -> "Applicant Name"
const formatLabel = (key) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());

const formatValue = (value) => {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return value;
};

// { applicantName: "A" } -> [["Applicant Name", "A"]], skipping empty values
const toEntries = (object, excludedKeys = []) =>
  Object.entries(object || {})
    .filter(([key, value]) => !excludedKeys.includes(key) && hasValue(value))
    .map(([key, value]) => [formatLabel(key), formatValue(value)]);

const saveApplication = (applicationNo, application) => {
  try {
    sessionStorage.setItem(storageKey(applicationNo), JSON.stringify(application));
  } catch {
    // Storage full or blocked: the screen still works, only reopening is lost
  }
};

const loadApplication = (applicationNo) => {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey(applicationNo)));
  } catch {
    return null;
  }
};

/* ───────────── Small UI components ───────────── */

// List of "label : value" rows
const InfoRows = ({ entries }) => (
  <Box>
    {entries.map(([label, value]) => (
      <Box
        key={label}
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "180px 1fr" },
          gap: { xs: 0.25, sm: 2 },
          py: 1,
          borderBottom: "1px solid #edf0ee",
        }}
      >
        <Typography color="text.secondary">{label}</Typography>
        <Typography fontWeight={500} sx={{ overflowWrap: "anywhere" }}>
          {String(value)}
        </Typography>
      </Box>
    ))}
  </Box>
);

// Titled block of rows
const DetailSection = ({ title, entries }) => (
  <Box sx={{ mt: 2 }}>
    <Typography fontWeight={600} sx={{ mb: 0.5 }}>{title}</Typography>
    <InfoRows entries={entries} />
  </Box>
);

// One bordered box with a small label and value
const SummaryCard = ({ label, value }) => (
  <Grid item xs={12} sm={6}>
    <Paper variant="outlined" sx={{ p: 1.5, height: "100%" }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography fontWeight={500} sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
    </Paper>
  </Grid>
);

/* ───────────── Page sections ───────────── */

const PageHeader = ({ applicationNo }) => (
  <Box sx={{ bgcolor: "#0d233f", color: "#fff", p: { xs: 2, sm: 3 }, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
    <Box>
      <Typography variant="h6" fontWeight={600}>Process Property Assessment Application</Typography>
      <Typography variant="body2" sx={{ opacity: 0.8 }}>Applicant details and property entry</Typography>
    </Box>
    <Chip
      label={applicationNo || "Assessment application"}
      sx={{ bgcolor: "#e3f5ee", color: "#0f4a3a", fontWeight: 600 }}
    />
  </Box>
);

const TenementStatus = ({ tenementNumbers, progress }) => (
  <Box sx={{ mt: 2, display: "flex", gap: 1, flexWrap: "wrap" }}>
    {tenementNumbers.map((number) => {
      const isSaved = progress.some(
        (item) => Number(item.tenementNumber) === number && item.transactionId
      );
      return (
        <Chip
          key={number}
          label={`Tenement ${number}: ${isSaved ? "Saved" : "Pending"}`}
          color={isSaved ? "success" : "default"}
          variant={isSaved ? "filled" : "outlined"}
        />
      );
    })}
  </Box>
);

const PropertyRecord = ({ property, index }) => (
  <Grid item xs={12}>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography fontWeight={600} sx={{ mb: 1 }}>Property record {index + 1}</Typography>
      <InfoRows entries={toEntries(property, NESTED_PROPERTY_KEYS)} />

      <DetailSection title="Owner details" entries={toEntries(property.ownerVO)} />
      <DetailSection title="Occupant details" entries={toEntries(property.occupantVO)} />
      <DetailSection title="Address details" entries={toEntries(property.addressVO)} />

      {property.propertyTransactionDetailsVO?.map((detail, i) => (
        <DetailSection
          key={detail.propertyTransactionDetailsId || i}
          title={`Assessment details ${i + 1}`}
          entries={toEntries(detail)}
        />
      ))}

      {property.documentVOs?.map((doc, i) => (
        <DetailSection
          key={doc.transactionDocumentId || i}
          title={`Document ${i + 1}`}
          entries={toEntries(doc, ["documentURLbase64"])}
        />
      ))}
    </Paper>
  </Grid>
);

// Table of the tenements already completed. Click a row to see its details.
const CompletedRecords = ({ applicationNo, applicantName, records, onSelect }) => (
  <Box sx={{ mt: 3 }}>
    <Typography variant="h6" sx={headingSx}>Completed records</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
      Click a row to see its details.
    </Typography>
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            {["No.", "Application number", "Applicant name", "Owner name", "Property name", "Flat no.", "Wing name", "Transaction ID", "Status"].map((heading) => (
              <TableCell key={heading} sx={{ fontWeight: 600 }}>{heading}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {records.map((record) => (
            <TableRow
              key={record.tenementNumber}
              hover
              tabIndex={0}
              onClick={() => onSelect(record)}
              onKeyDown={(event) => event.key === "Enter" && onSelect(record)}
              sx={{ cursor: "pointer" }}
            >
              <TableCell>{record.tenementNumber}</TableCell>
              <TableCell>{applicationNo}</TableCell>
              <TableCell>{applicantName || "—"}</TableCell>
              <TableCell>{record.ownerName || "—"}</TableCell>
              <TableCell>{record.propertyName || "—"}</TableCell>
              <TableCell>{record.flatNo || "—"}</TableCell>
              <TableCell>{record.wingName || "—"}</TableCell>
              <TableCell>{record.transactionId}</TableCell>
              <TableCell><Chip size="small" color="success" label="Completed" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  </Box>
);

// Popup with the details of the clicked row only
const RecordDialog = ({ record, applicationNo, application, onClose }) => (
  <Dialog open onClose={onClose} fullWidth maxWidth="sm">
    <DialogTitle sx={headingSx}>Completed record {record.tenementNumber}</DialogTitle>
    <DialogContent>
      <InfoRows
        entries={[
          ["Application number", applicationNo],
          ["Applicant name", application.applicantName || "—"],
          ["Mobile number", application.applicantMobile || "—"],
          ["Owner name", record.ownerName || "—"],
          ["Property name", record.propertyName || "—"],
          ["Flat no.", record.flatNo || "—"],
          ["Wing name", record.wingName || "—"],
          ["Transaction ID", record.transactionId || "—"],
          ["Status", "Completed"],
        ]}
      />
      {record.property && (
        <>
          <DetailSection title="Owner details" entries={toEntries(record.property.ownerVO)} />
          <DetailSection title="Address details" entries={toEntries(record.property.addressVO)} />
        </>
      )}
    </DialogContent>
    <DialogActions>
      <Button variant="contained" onClick={onClose}>OK</Button>
    </DialogActions>
  </Dialog>
);

// One API record -> one table row
const toRecord = (property, index) => {
  const owner = property.ownerVO || {};
  const address = property.addressVO || {};
  return {
    tenementNumber: index + 1,
    ownerName: owner.engOwnerName || owner.marOwnerName,
    propertyName: address.societyName || address.societyNameMarathi,
    flatNo: address.flatNo,
    wingName: address.wingName || address.wingNameMarathi,
    transactionId: property.propertyTransactionId || property.applicationId,
    property,
  };
};

/* ───────────── Processing screen (all assessment types) ───────────── */

const ApplicantSummary = ({ application }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [apiProperties, setApiProperties] = useState([]);

  // 1. Basic data
  const applicationNo = searchParams.get("applicationNo") || application.applicationId;
  const transactionTypeKey = getTypeKey(application);
  const properties = Array.isArray(application.propertyTransactionVO)
    ? application.propertyTransactionVO
    : [];

  // 2. Tenement progress
  const tenementCount = Math.max(1, Number(application.noOfTenaments) || 1);
  const tenementNumbers = Array.from({ length: tenementCount }, (_, i) => i + 1);
  const progress = getAssessmentTenementProgress(applicationNo);
  const tenementNames = getTenementNames(applicationNo);
  const savedRecords = progress
    .filter((item) => item.saved && item.transactionId)
    .sort((a, b) => Number(a.tenementNumber) - Number(b.tenementNumber))
    .map((item) => ({ ...item, ...tenementNames[Number(item.tenementNumber)] }));
  const savedCount = savedRecords.length;
  const allSaved = savedCount >= tenementCount;
  const nextTenement =
    tenementNumbers.find(
      (number) => !progress.some((item) => Number(item.tenementNumber) === number)
    ) || 1;

  // Rows from the backend
  useEffect(() => {
    const loadRecords = async () => {
      try {
        const response = await getPendingTransactionAssessmentDetails({
          transactionTypeKey,
          applicationId: applicationNo,
        });
        setApiProperties(response?.propertyTransactionVO || []);
      } catch (error) {
        console.error("Could not load assessment details", error);
      }
    };
    if (applicationNo && transactionTypeKey) loadRecords();
  }, [applicationNo, transactionTypeKey]);

  // Use API rows; fall back to the browser's saved rows if the API returns none
  const tableRecords = apiProperties.length ? apiProperties.map(toRecord) : savedRecords;

  // Keep a copy so this screen can reopen after "Close notice"
  useEffect(() => {
    saveApplication(applicationNo, application);
  }, [applicationNo, application]);

  // 3. Open the property entry page with details pre-filled
  const addProperty = () => {
    const params = new URLSearchParams({
      applicationNo: applicationNo || "",
      transactionTypeId: transactionTypeKey,
      applicationFromId: String(application.applicationFromId ?? 2),
      serviceName: "Assessment",
      tenementNumber: String(nextTenement),
    });
    PREFILL_KEYS.forEach((key) => {
      if (hasValue(application[key])) params.set(key, application[key]);
    });
    navigate(`/submitApplication?${params.toString()}`);
  };

  return (
    <DashBoardContainer>
      <Box sx={{ bgcolor: "#f3f5f2", p: { xs: 1.5, sm: 3 }, my: { xs: 1, md: 3 }, borderRadius: 2 }}>
        <Paper elevation={0} sx={{ maxWidth: 1180, mx: "auto", border: "1px solid #d6dcd8", borderRadius: 2, overflow: "hidden" }}>
          <PageHeader applicationNo={applicationNo} />

          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Chip
              label={`${savedCount} of ${tenementCount} tenements saved`}
              color={allSaved ? "success" : "default"}
              sx={{ mb: 2 }}
            />

            {/* Title + process button */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap", mb: 2 }}>
              <Box>
                <Typography variant="h6" sx={headingSx}>Applicant basic information</Typography>
                <Typography variant="body2" color="text.secondary">
                  Review the submitted application before entering property details.
                </Typography>
              </Box>
              <Button
                variant="contained"
                disabled={allSaved}
                onClick={addProperty}
                sx={{ bgcolor: "#1f5c4d", textTransform: "none", px: 2.5, "&:hover": { bgcolor: "#174a3e" } }}
              >
                {allSaved ? "All properties saved" : `Process tenement ${nextTenement}`}
              </Button>
            </Box>

            {/* Applicant details */}
            <Grid container spacing={1.5}>
              <SummaryCard label="Application number" value={applicationNo || "—"} />
              {APPLICANT_FIELDS
                .filter(([, key]) => hasValue(application[key]))
                .map(([label, key]) => (
                  <SummaryCard key={key} label={label} value={application[key]} />
                ))}
            </Grid>

            {tenementCount > 1 && (
              <TenementStatus tenementNumbers={tenementNumbers} progress={progress} />
            )}

            {properties.length > 0 && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" sx={{ ...headingSx, mb: 1.5 }}>Submitted property details</Typography>
                <Grid container spacing={1.5}>
                  {properties.map((property, index) => (
                    <PropertyRecord
                      key={property.propertyTransactionId || index}
                      property={property}
                      index={index}
                    />
                  ))}
                </Grid>
              </Box>
            )}

            {tableRecords.length > 0 && (
              <CompletedRecords
                applicationNo={applicationNo}
                applicantName={application.applicantName}
                records={tableRecords}
                onSelect={setSelectedRecord}
              />
            )}

            {selectedRecord && (
              <RecordDialog
                record={selectedRecord}
                applicationNo={applicationNo}
                application={application}
                onClose={() => setSelectedRecord(null)}
              />
            )}

            <Box sx={{ mt: 3 }}>
              <Button onClick={() => navigate(APPLICATION_LIST_PATH)} sx={{ textTransform: "none", color: "#1f5c4d" }}>
                Back to application list
              </Button>
            </Box>
          </Box>
        </Paper>
      </Box>
    </DashBoardContainer>
  );
};

/* ───────────── Entry point: decides which screen to show ───────────── */

const ProcessPropertyAssessmentApplication = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const applicationNo = searchParams.get("applicationNo");

  // From the list: use location.state. From the notice page: use the saved copy.
  const application =
    location.state?.assessmentApplication || (applicationNo && loadApplication(applicationNo));

  // Any clicked application opens, whatever its transaction type
  if (application) return <ApplicantSummary application={application} />;

  return <PropertyTransactionDashboard assessmentOnly />;
};

export default ProcessPropertyAssessmentApplication;