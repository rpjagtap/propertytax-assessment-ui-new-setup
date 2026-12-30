import React, { useEffect, useMemo, useState } from "react";
import DashBoardContainer from "../layout/dashboard-container";
import { Form, FormikProvider, useFormik } from "formik";
import ScrollTop from "../common/scrollTop";
import ScrollBottom from "../common/scrollBottom";
import {
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  TextField,
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Card,
  CardHeader,
  CardContent,
  Avatar,
  Divider,
  TableContainer,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
} from "@mui/material";
import { useNavigate, useSearchParams } from "react-router-dom";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import ArrowBack from "@mui/icons-material/ArrowBack";
import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import ApartmentOutlined from "@mui/icons-material/ApartmentOutlined";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import EventOutlined from "@mui/icons-material/EventOutlined";
import { useSelector } from "react-redux";
import { FormLabel, FormValue, GridRow } from "../common/custom-form-grid";
import FormTitle from "../form-fields/form-title";
import { labels } from "../../lang/labels";
import useApiState from "../common/useApiState";
import {
  getPendingTransactionAssessmentDetails,
  revertApplication,
  ViewProTransactionDoc,
} from "../../services/assessment-services";
import { showToastError, showToastSuccess } from "../common/toastHelper";
import { getErrorMsg } from "../../utils/helpers";
import { namChangeApplicationZoSchema } from "../../utils/validation-schema";
import AlertMsg from "../common/alert";

// Theme tokens
const NAVY = "#12233F";
const NAVY_LIGHT = "#1B3A63";
const MINT = "#0F6E56";
const MINT_BG = "#E1F5EE";
const BORDER = "#D5DCE6";

// Remark dropdown options - adjust "value" to match whatever your backend expects
const REMARK_TYPE_OPTIONS = [
  { value: "21_days_completed", label: "21 Day's Completed" },
  { value: "citizen_acceptance", label: "Citizen Acceptance" },
  { value: "citizen_objection", label: "Citizen Objection" },
];

// Route that hosts the SrRegister wizard, used both for "New Application" and now for "Edit".
// Update this if SrRegister is actually mounted at a different path.
const SR_REGISTER_ROUTE = "/PropertyTransactions";

// Read-only "label: value" row
const InfoRow = ({ label, value }) => (
  <Grid item xs={12} md={6}>
    <Box display="flex" alignItems="flex-start">
      <Box minWidth={160} pr={1}>
        <Typography fontWeight={600} fontSize={14} color={NAVY}>
          {label}:
        </Typography>
      </Box>
      <Typography fontSize={14} sx={{ wordBreak: "break-word", flex: 1 }}>
        {value || "-"}
      </Typography>
    </Box>
  </Grid>
);

const getDetailEntries = (record = {}, omittedKeys = []) =>
  Object.entries(record)
    .filter(([key, value]) => !omittedKeys.includes(key) && value !== null && value !== undefined && String(value).trim() !== "")
    .map(([key, value]) => [
      key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (letter) => letter.toUpperCase()),
      typeof value === "boolean" ? (value ? "Yes" : "No") : value,
    ]);

const SectionCard = ({ icon, title, subtitle, children, footer }) => (
  <Card elevation={3} sx={{ borderRadius: 3, mb: 3, overflow: "hidden" }}>
    <CardHeader
      avatar={
        <Avatar sx={{ bgcolor: MINT_BG, color: MINT, width: 36, height: 36 }}>
          {icon}
        </Avatar>
      }
      title={title}
      titleTypographyProps={{ fontWeight: 700, fontSize: 16, color: NAVY }}
      subheader={subtitle}
      sx={{ pb: 1 }}
    />
    <Divider />
    <CardContent sx={{ p: 3 }}>{children}</CardContent>
    {footer && (
      <>
        <Divider />
        <Box
          sx={{
            p: 2,
            display: "flex",
            justifyContent: "center",
            gap: 2,
            bgcolor: "#FAFBFD",
          }}
        >
          {footer}
        </Box>
      </>
    )}
  </Card>
);

const headCellSx = {
  fontWeight: 600,
  color: NAVY,
  borderRight: `1px solid ${BORDER}`,
};

const PropertyTransactionApplicationViewGP = () => {
  const lang = useSelector((state) => state.userDetails.lang);
  const { setLoading, error, setError } = useApiState();
  const [responseData, setResponseData] = useState({});
  const [selectedPropertyIds, setSelectedPropertyIds] = useState(new Set());
  const [detailDialog, setDetailDialog] = useState({ open: false, title: "", section: "", property: null });
  const [searchParams] = useSearchParams();
  const transactionTypeIdFromURL = searchParams.get("transactionTypeId");
  const propertyCodeFromURL = searchParams.get("propertyCode");
  const applicationNoFromURL = searchParams.get("applicationNo");
  const navigate = useNavigate();

  const initialState = {
    propertyCode: "",
    transactionTypeId: "",
    newMarOwnerName: "",
    newEngOwnerName: "",
    newMarOccupantName: "",
    newEngOccupantName: "",
    orderNo: "",
    userid: "",
    applicationId: "",
    remark: "",
    remarkType: "",
    remarks: "",
    action: "",
    hearingDate: "",
    hearingTime: "",
    hearingRemarks: "",
  };

  const formik = useFormik({
    initialValues: initialState,
    validationSchema: namChangeApplicationZoSchema,
    onSubmit: (values) => {
      alert(JSON.stringify(values, null, 2));
    },
  });

  // Fetch property details
  useEffect(() => {
    if (!applicationNoFromURL || !transactionTypeIdFromURL) return;

    const fetchPropertyDetails = async () => {
      try {
        setLoading(true);
        const payload = {
          transactionTypeKey: Number(transactionTypeIdFromURL) || 1,
          applicationId: applicationNoFromURL,
        };

        const response = await getPendingTransactionAssessmentDetails(payload);

        if (response) {
          setResponseData(response);
          setSelectedPropertyIds(new Set());
        }
      } catch (error) {
        showToastError(getErrorMsg(error));
      } finally {
        setLoading(false);
      }
    };
    fetchPropertyDetails();
  }, [applicationNoFromURL, transactionTypeIdFromURL, setLoading]);

  // Safe access to response data
  const propertyTransactions = responseData?.propertyTransactionVO || [];
  const getSelectionKey = (property, index) =>
    String(property.propertyTransactionId ?? `${property.applicationId || "application"}-${index}`);
  const allPropertiesSelected =
    propertyTransactions.length > 0 &&
    propertyTransactions.every((property, index) =>
      selectedPropertyIds.has(getSelectionKey(property, index)),
    );
  const somePropertiesSelected = propertyTransactions.some((property, index) =>
    selectedPropertyIds.has(getSelectionKey(property, index)),
  );

  const handleSelectAllProperties = (event) => {
    if (event.target.checked) {
      setSelectedPropertyIds(
        new Set(propertyTransactions.map((property, index) => getSelectionKey(property, index))),
      );
      return;
    }
    setSelectedPropertyIds(new Set());
  };

  const handleSelectProperty = (property, index) => (event) => {
    const selectionKey = getSelectionKey(property, index);
    setSelectedPropertyIds((current) => {
      const updated = new Set(current);
      if (event.target.checked) updated.add(selectionKey);
      else updated.delete(selectionKey);
      return updated;
    });
  };

  const vo = propertyTransactions[0] || {};
  const detailProperty = detailDialog.property || {};
  const detailFields = detailDialog.section === "transaction"
    ? getDetailEntries(detailProperty, ["ownerVO", "occupantVO", "addressVO", "documentVOs", "propertyTransactionDetailsVO"])
    : detailDialog.section === "owner"
      ? getDetailEntries(detailProperty.ownerVO)
      : detailDialog.section === "occupant"
        ? getDetailEntries(detailProperty.occupantVO)
        : detailDialog.section === "address"
          ? getDetailEntries(detailProperty.addressVO)
          : [];

  // Navigate to the SrRegister wizard in edit mode, carrying the identifiers it needs
  // to re-fetch and prefill this same application.
  const handleEditClick = () => {
    const queryParams = new URLSearchParams({
      applicationNo: applicationNoFromURL || vo.applicationId || "",
      transactionTypeId:
        transactionTypeIdFromURL || vo.transactionTypeKey || "",
      propertyCode: propertyCodeFromURL || vo.propertyCode || "",
      mode: "edit",
    }).toString();
    navigate(`${SR_REGISTER_ROUTE}?${queryParams}`);
  };

  const openDetailDialog = (property, section, title) => {
    setDetailDialog({ open: true, property, section, title });
  };

  const closeDetailDialog = () => {
    setDetailDialog({ open: false, property: null, section: "", title: "" });
  };

  // Submit handler
  const handleSubmit = async (actionType) => {
    const values = formik.values;
    const selectedRemarkTypeLabel =
      REMARK_TYPE_OPTIONS.find((opt) => opt.value === values.remarkType)
        ?.label || values.remarkType;
    const combinedRemark = `${selectedRemarkTypeLabel} - ${values.remarks}`;
    const body = {
      //requestId: generateUUID(),
      propertyTransactionVO: propertyTransactions.map((property, index) => ({
          // PropertyInfoForm
          propertyTransactionId: property.propertyTransactionId || "",
          transactionType: property.transactionType,
          propertyCode: property.propertyCode,
          propertyName: property.propertyName || "",
          propertyOccupantName: property.propertyOccupantName || "",
          propertyAddress: property.propertyAddress || "",
          propertyMobileNo: property.propertyMobileNo,
          zoneKey: property.zoneKey,
          gatKey: property.gatKey,
          zoneName: property.zoneName || "",
          gatName: property.gatName || "",
          totalArea: property.totalArea || 0,
          totalRateableValue: property.totalRateableValue || 0,
          sr1Date: property.sr1Date,
          applicationId: property.applicationId,
          applicationDate: property.applicationDate,
          transactionTypeKey: property.transactionTypeKey,
          //hearingDate: values.hearingDate,

          documentVOs: (property.documentVOs || []).map((doc) => ({
            documentURLbase64: doc.documentURLbase64,
            documentName: doc.documentName,
          })),
          // AssessmentTable
          propertyTransactionDetailsVO: (property.propertyTransactionDetailsVO || []).map(
            (row) => ({
              useType: row.useType,
              subUseType: row.subUseType,
              constructionType: row.constructionType,
              occuapncy: row.occuapncy,
              specialOccupant: row.specialOccupant,
              assessmentDate: row.assessmentDate,
              area: row.area,
              rateableValue: row.rateableValue,
              toilet: row.toilet,
              permision: row.permision,
              florage: row.florage,
              transactionType: row.transactionType,
              propertyTransactionDetailsId: row.propertyTransactionDetailsId,
            }),
          ),
          revertFormVO: {
            remark: combinedRemark,
            revertAction: actionType,
          },
          isSelect: selectedPropertyIds.has(getSelectionKey(property, index))
            ? "true"
            : "false",
        })),
    };

    const sessionData = sessionStorage.getItem("sessionData");
    const userDetails = JSON.parse(sessionData);
    const profileId = userDetails?.profileId;
    try {
      //console.log("Submitting with body:", body);
      setLoading(true);
      const response = await revertApplication(body);
      if (response?.applicationId !== "") {
        if (profileId === "8") {          // 8 is ZO
          showToastSuccess("Record saved successfully. Redirecting in 5 Sec");
          setTimeout(() => navigate("/PropertyTransactionsDashBoardZO"), 5000);
        } else if (Number(profileId) === 11) { // GP
          const remainingAfterSubmit = (rows) =>
            rows.filter((property, index) =>
              !selectedPropertyIds.has(getSelectionKey(property, index)),
            );

          try {
            const refreshedResponse = await getPendingTransactionAssessmentDetails({
              transactionTypeKey: Number(transactionTypeIdFromURL) || 1,
              applicationId: applicationNoFromURL,
            });
            const refreshedTransactions = Array.isArray(refreshedResponse?.propertyTransactionVO)
              ? refreshedResponse.propertyTransactionVO
              : [];
            // The details endpoint may return a stale copy briefly. Remove the
            // rows just submitted even when they still appear in its response.
            const remainingTransactions = remainingAfterSubmit(refreshedTransactions);

            if (remainingTransactions.length === 0) {
              showToastSuccess("All selected records are processed. Returning to the application list.");
              setTimeout(() => navigate("/PropertyAssessmentDashboardGP"), 1500);
            } else {
              setResponseData({
                ...refreshedResponse,
                propertyTransactionVO: remainingTransactions,
              });
              setSelectedPropertyIds(new Set());
              showToastSuccess("Selected records saved. Remaining records are shown below.");
            }
          } catch (refreshError) {
            const remainingTransactions = remainingAfterSubmit(propertyTransactions);
            if (remainingTransactions.length === 0) {
              showToastSuccess("All selected records are processed. Returning to the application list.");
              setTimeout(() => navigate("/PropertyAssessmentDashboardGP"), 1500);
            } else {
              setResponseData((current) => ({
                ...current,
                propertyTransactionVO: remainingTransactions,
              }));
              setSelectedPropertyIds(new Set());
              showToastSuccess("Selected records saved. Remaining records are shown below.");
              showToastError(`Could not refresh remaining records from the server. ${getErrorMsg(refreshError)}`);
            }
          }
        } else if (profileId === 14 && actionType === "reject") { // 14 is PA
          showToastSuccess("Record saved successfully. Redirecting in 5 Sec");
          setTimeout(() => navigate("/2"), 5000); // Send to Hearing -> S3
        } else if (profileId === 14 && actionType === "accept") {
          showToastSuccess("Record saved successfully. Redirecting in 5 Sec");
          setTimeout(() => navigate("/1"), 5000); // Send to sr2
        }
      } else {
        showToastError("Error occurred. Please try again.");
      }
    } catch (error) {
      showToastError(getErrorMsg(error));
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (documentName, documentURLbase64) => {
    try {
      const response = await ViewProTransactionDoc(
        documentName,
        documentURLbase64,
      );

      // Create blob using the response type from headers
      const contentType = response.type || "application/pdf"; // default PDF
      const blob = new Blob([response], { type: contentType });
      const url = window.URL.createObjectURL(blob);

      // Open in new tab
      const newWindow = window.open(url, "_blank");
      if (!newWindow) {
        alert("Please allow popups to view the file.");
      }

      // Optional: revoke the object URL after a while
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  // Determine whether Accept/Reject should be enabled
  const isActionDisabled =
    //!formik.values.remarkType?.trim() ||
    selectedPropertyIds.size === 0 ||
    !formik.values.remarks?.trim() ||
    (formik.values.remarkType === "citizen_objection" &&
      !formik.values.hearingDate);

  // Loading guard
  if (!responseData?.propertyTransactionVO?.length)
    return <div>Loading...</div>;

  return (
    <DashBoardContainer>
      {error && (
        <AlertMsg
          message={error}
          severity="error"
          onClose={() => setError("")}
        />
      )}
      <ScrollBottom />
      <ScrollTop />

      <Box sx={{ p: 2 }}>
        {/* Header band */}
        <Box
          sx={{
            px: 3,
            py: 2.5,
            mb: 3,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_LIGHT} 100%)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                bgcolor: "rgba(255,255,255,0.12)",
                color: "#5DCAA5",
              }}
            >
              <HomeWorkOutlined />
            </Avatar>
            <Box>
              <Typography sx={{ color: "#fff", fontWeight: 600, fontSize: 18 }}>
                {labels.NewPropertyRegistration[lang]}
              </Typography>
            </Box>
          </Box>

          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate(-1)}
            sx={{
              color: "#fff",
              borderColor: "rgba(255,255,255,0.5)",
              textTransform: "none",
              "&:hover": {
                borderColor: "#fff",
                bgcolor: "rgba(255,255,255,0.1)",
              },
            }}
          >
            Back
          </Button>
        </Box>

        {/* Edit action (kept disabled, as in the original)
        <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={handleEditClick}
          >
            Edit Application
          </Button>
        </Box> */}

        {/* Each row represents one tenement/property under this application. */}
        <SectionCard
          icon={<ApartmentOutlined fontSize="small" />}
          title={`Tenements under application ${applicationNoFromURL || vo.applicationId || ""}`}
        >
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: "#F2F6FA" }}>
                  <TableCell align="center">Tenement</TableCell>
                  <TableCell>Transaction Type</TableCell>
                  <TableCell>Owner Details</TableCell>
                  <TableCell>Occupant Details</TableCell>
                  <TableCell>Address</TableCell>
                  <TableCell align="center">Assessment</TableCell>
                  <TableCell align="center">Documents</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5 }}>
                      <Checkbox
                        size="small"
                        checked={allPropertiesSelected}
                        indeterminate={somePropertiesSelected && !allPropertiesSelected}
                        onChange={handleSelectAllProperties}
                        inputProps={{ "aria-label": "Select all applications" }}
                      />
                      <Typography variant="body2">Select App</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {propertyTransactions.map((property, index) => (
                  <TableRow key={property.propertyTransactionId || index} hover>
                    <TableCell align="center">{index + 1}</TableCell>
                    <TableCell><Button size="small" onClick={() => openDetailDialog(property, "transaction", "Transaction Type Details")} sx={{ textTransform: "none", justifyContent: "flex-start" }}>{property.transactionType || "View details"}</Button></TableCell>
                    <TableCell><Button size="small" onClick={() => openDetailDialog(property, "owner", "Owner Details")} sx={{ textTransform: "none" }}>View owner</Button></TableCell>
                    <TableCell><Button size="small" onClick={() => openDetailDialog(property, "occupant", "Occupant Details")} sx={{ textTransform: "none" }}>View occupant</Button></TableCell>
                    <TableCell><Button size="small" onClick={() => openDetailDialog(property, "address", "Property Address")} sx={{ textTransform: "none" }}>View address</Button></TableCell>
                    <TableCell align="center"><Button size="small" onClick={() => openDetailDialog(property, "assessment", "Assessment Details")} sx={{ textTransform: "none" }}>View</Button></TableCell>
                    <TableCell align="center"><Button size="small" onClick={() => openDetailDialog(property, "documents", "Documents")} sx={{ textTransform: "none" }}>View</Button></TableCell>
                    <TableCell align="center">
                      <Checkbox
                        size="small"
                        checked={selectedPropertyIds.has(getSelectionKey(property, index))}
                        onChange={handleSelectProperty(property, index)}
                        inputProps={{ "aria-label": `Select tenement ${index + 1}` }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </SectionCard>



        <Dialog open={detailDialog.open} onClose={closeDetailDialog} maxWidth="md" fullWidth>
          <DialogTitle>{detailDialog.title}</DialogTitle>
          <DialogContent dividers>
            {["transaction", "owner", "occupant", "address"].includes(detailDialog.section) && (
              <Grid container spacing={2}>
                {detailFields.map(([label, value]) => <InfoRow key={label} label={label} value={value} />)}
              </Grid>
            )}
            {detailDialog.section === "assessment" && (
              detailProperty.propertyTransactionDetailsVO?.length ? (
                <TableContainer sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead><TableRow sx={{ bgcolor: "#EEF2F7" }}>{["Use type", "Sub use type", "Construction type", "Occupancy", "Special occupant", "Assessment date", "Area", "Rate", "Rateable value", "Toilet", "Permission"].map((label) => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
                    <TableBody>{detailProperty.propertyTransactionDetailsVO.map((row, index) => <TableRow key={row.propertyTransactionDetailsId || index}>
                      <TableCell>{row.useType || "-"}</TableCell><TableCell>{row.subUseType || "-"}</TableCell><TableCell>{row.constructionType || "-"}</TableCell><TableCell>{row.occuapncy || "-"}</TableCell><TableCell>{row.specialOccupant || "-"}</TableCell><TableCell>{row.assessmentDate || "-"}</TableCell><TableCell>{row.area ?? "-"}</TableCell><TableCell>{row.rate ?? "-"}</TableCell><TableCell>{row.rateableValue ?? "-"}</TableCell><TableCell>{row.toilet ? "Yes" : "No"}</TableCell><TableCell>{row.permision ? "Yes" : "No"}</TableCell>
                    </TableRow>)}</TableBody>
                  </Table>
                </TableContainer>
              ) : <Typography color="text.secondary">No assessment details found.</Typography>
            )}
            {detailDialog.section === "documents" && (
              detailProperty.documentVOs?.length ? (
                <Table size="small"><TableHead><TableRow><TableCell>No.</TableCell><TableCell>Document</TableCell><TableCell align="center">Action</TableCell></TableRow></TableHead><TableBody>
                  {detailProperty.documentVOs.map((document, index) => <TableRow key={document.transactionDocumentId || index}><TableCell>{index + 1}</TableCell><TableCell>{document.documentName || "-"}</TableCell><TableCell align="center"><Button size="small" startIcon={<VisibilityIcon />} onClick={() => handleDownload(document.documentName, document.documentURLbase64)}>View</Button></TableCell></TableRow>)}
                </TableBody></Table>
              ) : <Typography color="text.secondary">No documents found.</Typography>
            )}
          </DialogContent>
          <DialogActions><Button onClick={closeDetailDialog}>Close</Button></DialogActions>
        </Dialog>

        {/* ---------- Remark + actions ---------- */}
        <SectionCard
          icon={<ChatBubbleOutline fontSize="small" />}
          title={labels.Remark[lang]}
          footer={
            <>
              <Button
                variant="contained"
                color="success"
                onClick={() => handleSubmit("accept")}
                disabled={isActionDisabled}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Submit
              </Button>
              <Button
                variant="contained"
                color="error"
                onClick={() => handleSubmit("reject")}
                disabled={isActionDisabled}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Reject
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                onClick={() => navigate("/PropertyAssessmentDashboardGP")} // Cancel action
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Cancel
              </Button>
            </>
          }
        >
          <Grid container spacing={2}>
            {/* Remark type dropdown */}
            {/* <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="remarkType-label">
                  {labels.Remark[lang]}
                </InputLabel>
                <Select
                  labelId="remarkType-label"
                  name="remarkType"
                  label={labels.Remark[lang]}
                  value={formik.values.remarkType}
                  onChange={(e) => {
                    formik.setFieldValue("remarkType", e.target.value);
                  }}
                >
                  {REMARK_TYPE_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid> */}

            {/* Remark text */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                maxRows={4}
                name="remarks"
                value={formik.values.remarks}
                onChange={formik.handleChange}
                placeholder="Remarks"
                variant="outlined"
                sx={{ "& textarea": { resize: "vertical" } }}
              />
            </Grid>

            {/* Citizen Objection - Hearing Details */}
            {formik.values.remarkType === "citizen_objection" && (
              <Grid item xs={12}>
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 2,
                    bgcolor: MINT_BG,
                    border: `1px solid ${BORDER}`,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                    <EventOutlined sx={{ color: MINT }} fontSize="small" />
                    <Typography fontWeight={700} fontSize={15} color={NAVY}>
                      Hearing Details
                    </Typography>
                  </Box>

                  <Grid container spacing={2}>
                    {/* Hearing Date */}
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        required
                        type="date"
                        label="Hearing Date"
                        name="hearingDate"
                        value={formik.values.hearingDate}
                        onChange={formik.handleChange}
                        InputLabelProps={{
                          shrink: true,
                        }}
                        sx={{ bgcolor: "#fff", borderRadius: 1 }}
                      />
                    </Grid>
                  </Grid>
                </Box>
              </Grid>
            )}
          </Grid>
        </SectionCard>
      </Box>
    </DashBoardContainer>
  );
};
export default PropertyTransactionApplicationViewGP;
