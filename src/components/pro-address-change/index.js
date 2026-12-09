import React, { useEffect, useMemo, useState } from "react";
import DashBoardContainer from "../layout/dashboard-container";
import { Form, FormikProvider, useFormik } from "formik";
import ScrollTop from "../common/scrollTop";
import ScrollBottom from "../common/scrollBottom";
import {
  Grid,
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardHeader,
  CardContent,
  Avatar,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import { useNavigate, useSearchParams } from "react-router-dom";
import ArrowBack from "@mui/icons-material/ArrowBack";
import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
import EditLocationAltOutlined from "@mui/icons-material/EditLocationAltOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import useApiState from "../common/useApiState";
import AlertMsg from "../common/alert";
import { addressChangeApplicationSchema } from "../../utils/validation-schema";
import { labels } from "../../lang/labels";
import { useSelector } from "react-redux";
import SelectInput from "../form-fields/select-input";
import { getErrorMsg } from "../../utils/helpers";
import { showToastError, showToastSuccess } from "../common/toastHelper";
import PropertyDocumentsForm from "../sr-register/propertyDocumentsForm";
import FormButtons from "../common/buttons";
import GlossyAlert from "../common/glossyAlert/glossyAlert";
import useFormAlert from "../common/useFormAlert/useFormAlert";
import {
  checkText,
  checkSelect,
  checkDocuments,
  cleanInput,
} from "../common/formValidation/formValidation";

import {
  getAllProTransactions,
  getGatByZonekey,
  getZoneByProfile,
  getPropertyForUpadate,
  getPropertyUpadateDetails,
  submitPropertyInfoChange,
  savePropertyUpdateDetails,
  ViewProTransactionDoc,
} from "../../services/assessment-services";

// Theme tokens
const NAVY = "#12233F";
const NAVY_LIGHT = "#1B3A63";
const MINT = "#0F6E56";
const MINT_BG = "#E1F5EE";

/* ------------------------------------------------------------------ */
/*  Page rules (the checks themselves live in utils/form-validation)   */
/* ------------------------------------------------------------------ */
/** Returns { fieldName: "message" } - empty object when everything is valid. */
const validateForm = (values) => {
  const errors = {};
  const set = (field, err) => {
    if (err) errors[field] = err;
  };

  set("zoneKey", checkSelect(values.zoneKey, "a zone"));
  set("gatKey", checkSelect(values.gatKey, "a gat"));
  set("remark", checkText(values.remark, "Remark", 3));
  set("marOwnerAddress", checkText(values.marOwnerAddress, "New owner address (Marathi)"));
  set("engOwnerAddress", checkText(values.engOwnerAddress, "New owner address (English)"));
  set("marOccupantAddress", checkText(values.marOccupantAddress, "New occupant address (Marathi)"));
  set("engOccupantAddress", checkText(values.engOccupantAddress, "New occupant address (English)"));
  set("marPropertyAddress", checkText(values.marPropertyAddress, "New property address (Marathi)"));
  set("engPropertyAddress", checkText(values.engPropertyAddress, "New property address (English)"));
  set("documents", checkDocuments(values.documents));

  return errors;
};

const getDocId = (doc) =>
  doc?.documentId ??
  doc?.transactionDocumentId ??
  doc?.mst_document_id ??
  doc?.mstDocumentId ??
  doc?.documentTypeId ??
  doc?.documentKey ??
  null;

/* ------------------------------------------------------------------ */
/*  Small layout components                                            */
/* ------------------------------------------------------------------ */
const FieldRow = ({ label, children }) => (
  <Grid item xs={12} md={6}>
    <Box display="flex" alignItems="flex-start">
      <Box minWidth={160} pt={0.5}>
        <Typography fontWeight={600} fontSize={14} color={NAVY}>
          {label}:
        </Typography>
      </Box>
      {children}
    </Box>
  </Grid>
);

const SectionCard = ({ icon, title, subtitle, children, footer }) => (
  <Card elevation={3} sx={{ borderRadius: 3, mb: 3, overflow: "hidden" }}>
    {title && (
      <>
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
      </>
    )}
    <CardContent sx={{ p: 3 }}>{children}</CardContent>
    {footer && (
      <>
        <Divider />
        <Box sx={{ p: 2, display: "flex", justifyContent: "center", bgcolor: "#FAFBFD" }}>
          {footer}
        </Box>
      </>
    )}
  </Card>
);

function generateUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    buf[6] = (buf[6] & 0x0f) | 0x40;
    buf[8] = (buf[8] & 0x3f) | 0x80;
    return [...buf]
      .map((b, i) =>
        [4, 6, 8, 10].includes(i)
          ? "-" + b.toString(16).padStart(2, "0")
          : b.toString(16).padStart(2, "0")
      )
      .join("");
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
const PropertyTraAppforadd = () => {
  const lang = useSelector((state) => state.userDetails?.lang);
  const currentUserId = useSelector((state) => state.userDetails?.userInfo?.userId);
  const { setLoading, error, setError } = useApiState();
  const navigate = useNavigate();

  const [allTrsactions, setAllTrsactions] = useState([]);
  const [zoneKeys, setZoneKeys] = useState([]);
  const [gatKeys, setGatKeys] = useState([]);
  const [searchParams] = useSearchParams();
  const transactionTypeIdFromURL = searchParams.get("transactionTypeId");
  const propertyCodeFromURL = searchParams.get("propertyCode");
  const applicationNoFromURL = searchParams.get("applicationNo");
  const applicationFromIdFromURL = searchParams.get("applicationFromId");

  const [propertyOwnerDetails, setPropertyOwnerDetails] = useState("");
  const [propertyOwnerDetailsEnglish, setPropertyOwnerDetailsEnglish] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [occupant, setOccupant] = useState("");
  const [occupantEnglish, setOccupantEnglish] = useState("");
  const [oldMarOwnerAddress, setOldMarOwnerAddress] = useState("");
  const [oldEngOwnerAddress, setOldEngOwnerAddress] = useState("");
  const [oldMarPropertyAddress, setOldMarPropertyAddress] = useState("");
  const [oldMarOccupantAddress, setoldMarOccupantAddress] = useState("");
  const [existingDocuments, setExistingDocuments] = useState([]);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionRemark, setRejectionRemark] = useState("");
  const [rejectionRemarkError, setRejectionRemarkError] = useState("");

  // red field errors + glossy alert state
  const { fieldErrors, alertState, showErrors, closeAlert, clearFieldError, registerRef } = useFormAlert();

  const initialState = {
    marOwnerAddress: "",
    marOccupantAddress: "",
    marPropertyAddress: "",
    engOwnerAddress: "",
    engOccupantAddress: "",
    engPropertyAddress: "",
    transactionTypeId: "",
    zoneKey: "",
    gatKey: "",
    orderNo: "",
    remark: "",
    documents: [
      {
        documentId: "",
        documentURLbase64: "",
      },
    ],
  };

  const formik = useFormik({
    initialValues: initialState,
    enableReinitialize: false,
    validationSchema: addressChangeApplicationSchema,
    validateOnMount: true,
    onSubmit: (values) => {
      alert(JSON.stringify(values, null, 2));
    },
  });

  const transactionsOptions = useMemo(
    () =>
      allTrsactions.map((item) => ({
        value: item.id,
        label: item.marTransactionTypeName,
      })),
    [allTrsactions]
  );

  // Set transaction type from URL
  useEffect(() => {
    if (transactionTypeIdFromURL && transactionsOptions.length > 0) {
      const match = transactionsOptions.find(
        (item) => String(item.value) === String(transactionTypeIdFromURL)
      );
      if (match) {
        formik.setFieldValue("transactionTypeId", match.value);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactionTypeIdFromURL, transactionsOptions]);

  // Load transaction types + zones (once)
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [allProTransactionsRes, zonesRes] = await Promise.all([
          getAllProTransactions(),
          getZoneByProfile(),
        ]);
        setAllTrsactions(allProTransactionsRes);
        setZoneKeys(zonesRes.zoneLst);
        if (zonesRes.zoneLst.length === 1) {
          formik.setFieldValue("zoneKey", zonesRes.zoneLst[0].value);
        }
      } catch (error) {
        showToastError(getErrorMsg(error));
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load gats whenever the zone changes
  useEffect(() => {
    formik.setFieldValue("gatKey", "");
    setGatKeys([]);
    const loadGatData = async () => {
      try {
        setLoading(true);
        const gatRes = await getGatByZonekey({
          zoneKey: formik.values.zoneKey,
        });
        setGatKeys(gatRes.gatLst);
        if (gatRes.gatLst.length === 1) {
          formik.setFieldValue("gatKey", gatRes.gatLst[0].value);
        }
      } catch (error) {
        showToastError(getErrorMsg(error));
      } finally {
        setLoading(false);
      }
    };
    if (formik.values.zoneKey) {
      loadGatData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formik.values.zoneKey]);

  // Fetch property only when propertyCode, zoneKey AND gatKey are all available
  useEffect(() => {
    const { zoneKey, gatKey } = formik.values;
    if (!propertyCodeFromURL || !zoneKey || !gatKey) return;

    const loadPropertyOwnerDetails = async () => {
      try {
        setLoading(true);
        const response = await getPropertyForUpadate({
          propertyCode: propertyCodeFromURL,
          transactionTypeKey: transactionTypeIdFromURL,
          zoneKey,
          gatKey,
        });
        if (response) {
          setPropertyOwnerDetails(response.oldMarOwnerName || "");
          setPropertyOwnerDetailsEnglish(response.oldEngOwnerName || "");
          setMobileNo(response.propertyMobileNo || "");
          setOccupant(response.oldMarOccupantName || "");
          setOccupantEnglish(response.oldEngOccupantName || "");
          setOldMarOwnerAddress(response.oldMarOwnerAddress || "");
          setOldEngOwnerAddress(response.oldEngOwnerAddress || "");
          setOldMarPropertyAddress(response.oldMarPropertyAddress || "");
          setoldMarOccupantAddress(response.oldMarOccupantAddress || "");
          setExistingDocuments(
            (response.documentVOs || []).map((doc) => ({
              ...doc,
              documentId: getDocId(doc),
              documentURL: doc.documentURL ?? doc.documentURLbase64,
              documentURLbase64: doc.documentURLbase64 ?? doc.documentURL,
            })),
          );
        }
      } catch (error) {
        setExistingDocuments([]);
        setPropertyOwnerDetails("");
        setPropertyOwnerDetailsEnglish("");
        setMobileNo("");
        setOccupant("");
        setOccupantEnglish("");
        setOldMarOwnerAddress("");
        setOldEngOwnerAddress("");
        setOldMarPropertyAddress("");
        setoldMarOccupantAddress("");
        showToastError(getErrorMsg(error));
      } finally {
        setLoading(false);
      }
    };
    loadPropertyOwnerDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    propertyCodeFromURL,
    transactionTypeIdFromURL,
    formik.values.zoneKey,
    formik.values.gatKey,
  ]);

  // Prefill the new-address fields with the current addresses.
  useEffect(() => {
    if (oldMarOwnerAddress || oldMarOccupantAddress || oldMarPropertyAddress) {
      formik.resetForm({
        values: {
          ...formik.values,
          marOwnerAddress: oldMarOwnerAddress || formik.values.marOwnerAddress,
          marOccupantAddress: oldMarOccupantAddress || formik.values.marOccupantAddress,
          marPropertyAddress: oldMarPropertyAddress || formik.values.marPropertyAddress,
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oldMarOwnerAddress, oldMarOccupantAddress, oldMarPropertyAddress]);

  // Match the name-correction flow: applicationFromId=2 uploads; otherwise show saved documents.
  const uploadMode = applicationFromIdFromURL === "2";
  const isCitizenApplication = !uploadMode;

  const handleDownload = async (documentName, documentURL) => {
    try {
      const response = await ViewProTransactionDoc(documentName, documentURL);
      const blob = new Blob([response], {
        type: response.type || "application/pdf",
      });
      const url = window.URL.createObjectURL(blob);
      const newWindow = window.open(url, "_blank");
      if (!newWindow) alert("Please allow popups to view the file.");
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (error) {
      showToastError(getErrorMsg(error));
    }
  };

  const resolveDocumentIds = async (values) => {
    if (existingDocuments.every((doc) => getDocId(doc))) {
      return existingDocuments;
    }

    const pending = await getPropertyUpadateDetails({
      transactionTypeKey: values.transactionTypeId,
      applicationId: applicationNoFromURL,
    });
    const pendingDocuments = pending?.propertyUpdateVO?.[0]?.documentVOs || [];

    const resolvedDocuments = existingDocuments.map((doc) => {
      const matchingDocument = pendingDocuments.find(
        (pendingDoc) =>
          (pendingDoc.documentURL && pendingDoc.documentURL === doc.documentURL) ||
          (pendingDoc.documentURLbase64 &&
            pendingDoc.documentURLbase64 === doc.documentURL) ||
          (pendingDoc.documentName &&
            pendingDoc.documentName === doc.documentName),
      );
      return { ...doc, documentId: getDocId(doc) ?? getDocId(matchingDocument) };
    });

    return resolvedDocuments.some((doc) => !doc.documentId)
      ? null
      : resolvedDocuments;
  };

  /* ---------- field change helper ---------- */
  const handleTextChange = (e) => {
    const { name, value } = e.target;
    formik.setFieldValue(name, cleanInput(name, value, "text"));
    clearFieldError(name);
  };

  /* ---------- submit ---------- */
  const handleSubmit = async () => {
    const values = formik.values;

    const errors = validateForm(values);
    if (isCitizenApplication) {
      if (existingDocuments.length === 0) {
        errors.documents = "No document is attached to this application.";
      } else {
        delete errors.documents;
      }
    }
    if (showErrors(errors)) return; // opens the alert and stops

    let documentsForBody = existingDocuments;
    if (isCitizenApplication) {
      try {
        documentsForBody = await resolveDocumentIds(values);
      } catch (error) {
        showToastError(getErrorMsg(error));
        return;
      }
      if (!documentsForBody) {
        showToastError(
          "Document id is missing for this application. Please contact support.",
        );
        return;
      }
    }

    const body = {
      requestId: generateUUID(),
      channelName: "PropertyTax",
      propertyUpdateVOs: [
        {
          transactionTypeKey: values.transactionTypeId,
          propertyCode: propertyCodeFromURL,
          zoneKey: values.zoneKey,
          gatKey: values.gatKey,
          orderNo: values.orderNo,
          remark: values.remark.trim(),
          applicationId: applicationNoFromURL,
          oldEngOwnerName: values.occupantName, // NOTE: not a formik field, so this is undefined
          oldMarOwnerAddress: oldMarOwnerAddress,
          oldEngOwnerAddress: oldEngOwnerAddress,
          // mobileNo: mobileNo,
          oldMarOwnerName: propertyOwnerDetails,
          oldMarOccupantName: occupant,
          newMarOwnerAddress: values.marOwnerAddress.trim(),
          newEngOwnerAddress: values.engOwnerAddress.trim(),
          newMarOccupantAddress: values.marOccupantAddress.trim(),
          newEngOccupantAddress: values.engOccupantAddress.trim(),
          newMarPropertyAddress: values.marPropertyAddress.trim(),
          newEngPropertyAddress: values.engPropertyAddress.trim(),
          oldMarPropertyAddress: oldMarPropertyAddress,
          oldMarOccupantAddress: oldMarOccupantAddress,
          documentVOs: isCitizenApplication
            ? documentsForBody.map((doc) => ({
                documentId: doc.documentId,
                documentName: doc.documentName,
                documentURL: doc.documentURL,
              }))
            : values.documents
                .filter((doc) => doc.documentId && doc.documentURLbase64)
                .map((doc) => ({
                  documentId: doc.documentId,
                  documentURLbase64: doc.documentURLbase64,
                })),
        },
      ],
    };
    try {
      setLoading(true);
      const response = await submitPropertyInfoChange(body);
      if (response?.responseStatus === "Success") {
        showToastSuccess("Thank you for your application. You will be redirected in 5 seconds...");
        setTimeout(() => {
          navigate("/PropertyTransactionsDashBoard");
        }, 5000);
      } else {
        showToastError("Error occurred. Please try again.");
      }
    } catch (error) {
      showToastError(getErrorMsg(error));
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    const rejectReason = rejectionRemark.trim();
    const rejectReasonError = checkText(rejectReason, "Rejection reason", 3);
    if (rejectReasonError) {
      setRejectionRemarkError(rejectReasonError);
      return;
    }

    try {
      setLoading(true);
      const values = formik.values;
      const pendingDetails = await getPropertyUpadateDetails({
        transactionTypeKey: values.transactionTypeId,
        applicationId: applicationNoFromURL,
      });
      const pendingUpdate = pendingDetails?.propertyUpdateVO?.[0] || {};
      const fallbackMarAddress = oldMarOwnerAddress || oldMarOccupantAddress || oldMarPropertyAddress;
      const fallbackEngAddress = oldEngOwnerAddress || fallbackMarAddress;
      const response = await savePropertyUpdateDetails({
        propertyCode: propertyCodeFromURL,
        transactionTypeKey: values.transactionTypeId,
        newMarOwnerName: pendingUpdate.newMarOwnerName || propertyOwnerDetails,
        newEngOwnerName: pendingUpdate.newEngOwnerName || propertyOwnerDetailsEnglish || propertyOwnerDetails,
        newMarOccupantName: pendingUpdate.newMarOccupantName || occupant,
        newEngOccupantName: pendingUpdate.newEngOccupantName || occupantEnglish || occupant,
        newMarOwnerAddress: values.marOwnerAddress.trim() || pendingUpdate.newMarOwnerAddress || fallbackMarAddress,
        newEngOwnerAddress: values.engOwnerAddress.trim() || pendingUpdate.newEngOwnerAddress || fallbackEngAddress,
        newMarOccupantAddress: values.marOccupantAddress.trim() || pendingUpdate.newMarOccupantAddress || fallbackMarAddress,
        newEngOccupantAddress: values.engOccupantAddress.trim() || pendingUpdate.newEngOccupantAddress || fallbackEngAddress,
        newMarPropertyAddress: values.marPropertyAddress.trim() || pendingUpdate.newMarPropertyAddress || fallbackMarAddress,
        newEngPropertyAddress: values.engPropertyAddress.trim() || pendingUpdate.newEngPropertyAddress || fallbackEngAddress,
        orderNo: pendingUpdate.orderNo || values.orderNo || "",
        userid: currentUserId,
        applicationId: applicationNoFromURL,
        action: "reject",
        rejectReason,
      });

      if (response?.applicationId !== "") {
        setRejectDialogOpen(false);
        showToastSuccess("Application rejected successfully. Redirecting in 5 seconds...");
        setTimeout(() => navigate("/PropertyTransactionsDashBoard"), 5000);
      } else {
        showToastError("Error occurred. Please try again.");
      }
    } catch (error) {
      showToastError(getErrorMsg(error));
    } finally {
      setLoading(false);
    }
  };

  // editable text field with inline error
  const editableField = (name) => (
    <TextField
      variant="standard"
      size="small"
      name={name}
      required
      value={formik.values[name]}
      inputRef={registerRef(name)}
      onChange={handleTextChange}
      onBlur={formik.handleBlur}
      error={Boolean(fieldErrors[name])}
      helperText={fieldErrors[name] || ""}
      sx={{ width: "100%" }}
    />
  );

  return (
    <DashBoardContainer>
      {error && (
        <AlertMsg
          message={error}
          severity="error"
          onClose={() => {
            setError("");
          }}
        />
      )}

      <ScrollBottom />
      <ScrollTop />

      {/* Glossy validation alert */}
      <GlossyAlert
        open={alertState.open}
        title="Please complete the form"
        messages={alertState.messages}
        buttonText="Got it"
        onClose={closeAlert}
      />

      <Dialog
        open={rejectDialogOpen}
        onClose={() => setRejectDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Reason for rejection</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Enter a clear reason for rejecting this application. At least 3 letters or numbers are required.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Rejection reason"
            value={rejectionRemark}
            onChange={(event) => {
              setRejectionRemark(event.target.value);
              if (rejectionRemarkError) setRejectionRemarkError("");
            }}
            error={Boolean(rejectionRemarkError)}
            helperText={rejectionRemarkError}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button type="button" variant="contained" color="error" onClick={handleReject}>
            Confirm rejection
          </Button>
        </DialogActions>
      </Dialog>

      <Box sx={{ p: 2 }}>
        <FormikProvider value={formik}>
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
              <Avatar sx={{ width: 48, height: 48, bgcolor: "rgba(255,255,255,0.12)", color: "#5DCAA5" }}>
                <HomeWorkOutlined />
              </Avatar>
              <Box>
                <Typography sx={{ color: "#fff", fontWeight: 600, fontSize: 18 }}>
                  {labels?.AddressChangeApplicationType?.[lang] || "Address Change Application"}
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
                "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" },
              }}
            >
              Back
            </Button>
          </Box>

          <Form>
            {/* ---------- Current details (read-only) ---------- */}
            <SectionCard
              icon={<HomeWorkOutlined fontSize="small" />}
              title={labels?.CurentPropertyDetails?.[lang] || "Curent Property Details"}
            >
              <Grid container spacing={3}>
                <FieldRow label={labels.Type[lang]}>
                  <SelectInput name="transactionTypeId" options={transactionsOptions} disabled />
                </FieldRow>

                <FieldRow label={labels.PropertyNumber[lang]}>
                  <TextField fullWidth variant="standard" size="small" name="propertyCode" disabled value={propertyCodeFromURL || ""} />
                </FieldRow>

                <FieldRow label={labels.Zone[lang]}>
                  <SelectInput name="zoneKey" options={zoneKeys} />
                </FieldRow>

                <FieldRow label={labels.Gat[lang]}>
                  <SelectInput name="gatKey" options={gatKeys} />
                </FieldRow>

                <FieldRow label={labels.ownerName[lang]}>
                  <TextField variant="standard" size="small" name="propertyOwnerName" disabled value={propertyOwnerDetails} sx={{ width: "100%" }} />
                </FieldRow>

                <FieldRow label={labels.OwnerAddress[lang]}>
                  <TextField variant="standard" size="small" name="currentOwnerAddress" disabled value={oldMarOwnerAddress} sx={{ width: "100%" }} />
                </FieldRow>

                <FieldRow label={labels.occupantName[lang]}>
                  <TextField variant="standard" size="small" name="occupantName" disabled value={occupant} sx={{ width: "100%" }} />
                </FieldRow>

                <FieldRow label={labels.OccupantAddress[lang]}>
                  <TextField variant="standard" size="small" name="currentOccupantAddress" disabled value={oldMarOccupantAddress} sx={{ width: "100%" }} />
                </FieldRow>

                <FieldRow label={labels.PropertyAddress[lang]}>
                  <TextField variant="standard" size="small" name="currentPropertyAddress" disabled value={oldMarPropertyAddress} sx={{ width: "100%" }} />
                </FieldRow>

                <FieldRow label={labels.RemarkForProperty[lang]}>
                  {editableField("remark")}
                </FieldRow>
              </Grid>
            </SectionCard>

            {/* ---------- New address details ---------- */}
            <SectionCard
              icon={<EditLocationAltOutlined fontSize="small" />}
              title={labels?.NewDetails?.[lang] || "New details"}
              subtitle={
                labels?.UpdatedAddressesInfo?.[lang] ||
                "मालक, भोगवटादार आणि मालमत्तेचे अद्ययावत पत्ते दोन्ही भाषांमध्ये प्रविष्ट करा"
              }
            >
              <Grid container spacing={3}>
                <FieldRow label={labels.OwnerAddress[lang]}>
                  {editableField("marOwnerAddress")}
                </FieldRow>

                <FieldRow label={labels.newEngownerAddress[lang]}>
                  {editableField("engOwnerAddress")}
                </FieldRow>

                <FieldRow label={labels.OccupantAddress[lang]}>
                  {editableField("marOccupantAddress")}
                </FieldRow>

                <FieldRow label={labels.OccupantAddressEnglish[lang]}>
                  {editableField("engOccupantAddress")}
                </FieldRow>

                <FieldRow label={labels.PropertyAddressMar[lang]}>
                  {editableField("marPropertyAddress")}
                </FieldRow>

                <FieldRow label={labels.PropertyAddressEng[lang]}>
                  {editableField("engPropertyAddress")}
                </FieldRow>
              </Grid>
            </SectionCard>

            {/* ---------- Documents + submit ---------- */}
            <SectionCard
              footer={
                <FormButtons
                  // !formik.isValid removed so the click always reaches
                  // handleSubmit and the alert can be shown.
                  disabled={!formik.dirty}
                  handleSubmitButtonClick={handleSubmit}
                  resetForm={() => {
                    window.location.reload();
                  }}
                  submitBtnLabel="Submit"
                  isSubmitIcon={false}
                  cancelRedirect="/PropertyTransactionsDashBoard"
                  cancelBtnLabel="Back"
                  afterCancel={
                    <Button
                      type="button"
                      variant="contained"
                      size="small"
                      style={{ backgroundColor: "#f00", backgroundImage: "none", color: "#fff" }}
                      sx={{
                        backgroundColor: "red",
                        backgroundImage: "none",
                        color: "#fff",
                        "&:hover": { backgroundColor: "#cc0000", backgroundImage: "none" },
                      }}
                      onClick={() => {
                        setRejectionRemark("");
                        setRejectionRemarkError("");
                        setRejectDialogOpen(true);
                      }}
                      disabled={!applicationNoFromURL}
                    >
                      Reject
                    </Button>
                  }
                />
              }
            >
              {isCitizenApplication ? (
                <Table size="small" sx={{ width: "100%" }}>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#EEF2F7" }}>
                      <TableCell>Sr.</TableCell>
                      <TableCell>{labels.docs[lang]}</TableCell>
                      <TableCell align="center">View</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {existingDocuments.map((doc, index) => (
                      <TableRow key={doc.documentId ?? index}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{doc.documentName}</TableCell>
                        <TableCell align="center">
                          <VisibilityIcon
                            fontSize="small"
                            onClick={() =>
                              handleDownload(doc.documentName, doc.documentURL)
                            }
                            sx={{ color: MINT, cursor: "pointer" }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Grid container spacing={3}>
                  <Grid container item spacing={3} xs={12}>
                    <PropertyDocumentsForm />
                  </Grid>
                </Grid>
              )}

              {fieldErrors.documents && (
                <Typography color="error" variant="body2" align="center" sx={{ mt: 2 }}>
                  {fieldErrors.documents}
                </Typography>
              )}
            </SectionCard>
          </Form>
        </FormikProvider>
      </Box>
    </DashBoardContainer>
  );
};

export default PropertyTraAppforadd;
