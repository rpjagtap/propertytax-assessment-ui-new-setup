import React, { useEffect, useState } from "react";
import { Box, FormControlLabel, Grid, Paper, Radio, RadioGroup, Typography } from "@mui/material";
import { Form, FormikProvider, useFormik } from "formik";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import DashBoardContainer from "../layout/dashboard-container";
import ScrollTop from "../common/scrollTop";
import ScrollBottom from "../common/scrollBottom";
import SelectInput from "../form-fields/select-input";
import TextInput from "../form-fields/text-input";
import NumericTextInput from "../form-fields/numeric-text-input";
import FormButtons from "../common/buttons";
import useApiState from "../common/useApiState";
import AlertMsg from "../common/alert";
import { showToastError, showToastSuccess } from "../common/toastHelper";
import { getErrorMsg } from "../../utils/helpers";
import { propertyAssessmentApplicationSchema } from "../../utils/validation-schema";
import {
  getAllProTransactions,
  getGatByZonekey,
  getZoneByProfile,
  submitPropertyTransactionApplication,
  validatePropertyCode,
} from "../../services/assessment-services";

// Transaction type ids returned by the transaction type list API
const TRANSACTION_TYPE = {
  NEW: 1,
  ADDITIONAL_CONSTRUCTION: 2,
  USAGE_CHANGE: 11,
};

const initialValues = {
  transactionTypeId: "", zoneKey: "", gatKey: "", propertyCode: "", applicantName: "",
  applicantMobile: "", applicantEmail: "", assessmentType: "", noOfTenaments: "",
  societyName: "", surveyGatBlockNo: "", landmark: "", village: "", pincode: "",
};

function generateUUID() {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
}

const PropertyAssessmentApplication = () => {
  const lang = useSelector((state) => state.userDetails.lang);
  const t = (english, marathi) => (lang === "ma" ? marathi : english);
  const { setLoading, error, setError } = useApiState();
  const [transactionTypes, setTransactionTypes] = useState([]);
  const [zones, setZones] = useState([]);
  const [gats, setGats] = useState([]);
  const [isPropertyCodeValid, setIsPropertyCodeValid] = useState(false);
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues,
    validationSchema: propertyAssessmentApplicationSchema,
    onSubmit: () => submitApplication(),
  });

  const typeId = Number(formik.values.transactionTypeId);
  const isNavin = typeId === TRANSACTION_TYPE.NEW;
  const requiresPropertyCode = [
    TRANSACTION_TYPE.ADDITIONAL_CONSTRUCTION,
    TRANSACTION_TYPE.USAGE_CHANGE,
  ].includes(typeId);
  const isSociety = formik.values.assessmentType === "Society";
  const prakarOptions = transactionTypes
    .filter((item) => item.transactionTypeIsActive === "Y")
    .map((item) => ({
      id: item.id,
      label: lang === "ma" ? item.marTransactionTypeName : item.engTransactionTypeName,
    }));

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [typesRes, zonesRes] = await Promise.all([
          getAllProTransactions("Assessment"),
          getZoneByProfile(),
        ]);
        setTransactionTypes(Array.isArray(typesRes) ? typesRes : []);
        const zoneList = zonesRes?.zoneLst || [];
        setZones(zoneList);
        if (zoneList.length === 1) formik.setFieldValue("zoneKey", zoneList[0].value);
      } catch (e) {
        showToastError(getErrorMsg(e));
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setGats([]);
    formik.setFieldValue("gatKey", "");
    if (!formik.values.zoneKey) return;
    (async () => {
      try {
        setLoading(true);
        const res = await getGatByZonekey({ zoneKey: formik.values.zoneKey });
        const gatList = res?.gatLst || [];
        setGats(gatList);
        if (gatList.length === 1) formik.setFieldValue("gatKey", gatList[0].value);
      } catch (e) {
        showToastError(getErrorMsg(e));
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formik.values.zoneKey]);

  const submitApplication = async () => {
    const v = formik.values;
    if (requiresPropertyCode && (!String(v.propertyCode || "").trim() || !isPropertyCodeValid)) {
      showToastError("Please enter and validate the Property Code.");
      return;
    }

    const transaction = {
      transactionTypeId: Number(v.transactionTypeId),
      zoneKey: Number(v.zoneKey),
      gatKey: Number(v.gatKey),
      applicantName: v.applicantName.trim(),
      applicantMobile: v.applicantMobile,
      applicantEmail: v.applicantEmail.trim(),
      documentVOs: [],
    };
    if (requiresPropertyCode) transaction.propertyCode = v.propertyCode.trim();
    if (isNavin) {
      Object.assign(transaction, {
        assessmentType: v.assessmentType,
        surveyGatBlockNo: v.surveyGatBlockNo.trim(),
        landmark: v.landmark.trim(),
        village: v.village.trim(),
        pincode: v.pincode,
      });
      if (isSociety) {
        Object.assign(transaction, {
          noOfTenaments: Number(v.noOfTenaments),
          societyName: v.societyName.trim(),
        });
      }
    }

    try {
      setLoading(true);
      const res = await submitPropertyTransactionApplication({
        applicationFromId: 2,
        requestId: generateUUID(),
        channelName: "PropertyTax",
        propertyTransactionVO: [transaction],
      });
      if (!res?.applicationNo) {
        showToastError("Application submission failed. Please try again.");
        return;
      }
      showToastSuccess(`Thank you for your application. Your application number is ${res.applicationNo}.`);
      setTimeout(
        () => navigate("/ProcessPropertyAssessmentApplication"),
        5000
      );
    } catch (e) {
      showToastError(getErrorMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const handlePropertyCodeBlur = async (event) => {
    if (!requiresPropertyCode) return;
    const propertyCode = event.target.value.trim();
    setIsPropertyCodeValid(false);
    if (!propertyCode || !formik.values.zoneKey || !formik.values.gatKey) {
      if (propertyCode) showToastError("Please select Zone and Gat before validating the Property Code.");
      return;
    }
    try {
      setLoading(true);
      const res = await validatePropertyCode({
        propertyCode,
        zoneKey: formik.values.zoneKey,
        gatKey: formik.values.gatKey,
      });
      const status = String(res?.status || "");
      if (status.toLowerCase().includes("zone or gat does not match")) {
        showToastError(status);
        formik.setFieldValue("propertyCode", "");
        return;
      }
      setIsPropertyCodeValid(true);
    } catch (e) {
      showToastError(getErrorMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const resetPropertyCode = () => {
    setIsPropertyCodeValid(false);
    formik.setFieldValue("propertyCode", "");
  };

  const handleCancel = () => {
    setIsPropertyCodeValid(false);
    formik.resetForm();
  };

  const field = (label, component, { required = true, size = 6 } = {}) => (
    <Grid item xs={12} md={size}>
      <Typography component="div" sx={{ fontSize: 14, fontWeight: 600, color: "#34495e", mb: 0.5 }}>
        {label}
        {required && <Box component="span" sx={{ color: "error.main", ml: 0.5 }}>*</Box>}
      </Typography>
      <Box sx={{ "& .MuiFormControl-root": { width: "100%", m: 0 } }}>{component}</Box>
    </Grid>
  );

  const section = (title, children) => (
    <Box sx={{ border: "1px solid #e1e7ef", borderRadius: 2, mb: 2.5, overflow: "hidden" }}>
      <Typography sx={{ px: 2.5, py: 1.25, fontWeight: 700, color: "#0d233f", bgcolor: "#f4f7fb", borderBottom: "1px solid #e1e7ef", borderLeft: "4px solid #14406a" }}>
        {title}
      </Typography>
      <Box sx={{ p: 2.5 }}>
        <Grid container columnSpacing={4} rowSpacing={2.5} alignItems="flex-start">{children}</Grid>
      </Box>
    </Box>
  );

  const applicantSize = requiresPropertyCode ? 6 : 4;

  return (
    <DashBoardContainer>
      {error && <AlertMsg message={error} severity="error" onClose={() => setError("")} />}
      <ScrollBottom />
      <ScrollTop />
      <Paper elevation={0} sx={{ maxWidth: 1100, mx: "auto", my: { xs: 1, md: 3 }, border: "1px solid #d6dee8", borderRadius: 3, overflow: "hidden" }}>
        <Box sx={{ background: "linear-gradient(90deg, #0d233f 0%, #14406a 100%)", py: 1.5, px: 3 }}>
          <Typography variant="h5" fontWeight={700} align="center" sx={{ color: "#fff" }}>
            {t("Property Assessment Application", "मालमत्ता कर आकारणी अर्ज")}
          </Typography>
        </Box>

        <Box sx={{ p: { xs: 1.5, sm: 3 } }}>
          <FormikProvider value={formik}>
            <Form>
              {section(t("Application details", "अर्जाचा तपशील"), <>
                {field(t("Prakar", "प्रकार"),
                  <SelectInput name="transactionTypeId" options={prakarOptions} variant="standard" onChange={resetPropertyCode} />, { size: 4 })}
                {field(t("Zone", "झोन"),
                  <SelectInput name="zoneKey" options={zones} variant="standard" onChange={resetPropertyCode} />, { size: 4 })}
                {field(t("Gat", "गट क्रमांक"),
                  <SelectInput name="gatKey" options={gats} variant="standard" onChange={resetPropertyCode} />, { size: 4 })}
              </>)}

              {section(t("Applicant details", "अर्जदाराचा तपशील"), <>
                {requiresPropertyCode && field(t("Property Code", "मालमत्ता कोड"),
                  <TextInput name="propertyCode" variant="standard" onChange={() => setIsPropertyCodeValid(false)} onBlur={handlePropertyCodeBlur} />)}
                {field(t("Applicant Name", "अर्जदाराचे नाव"),
                  <TextInput name="applicantName" variant="standard" />, { size: applicantSize })}
                {field(t("Mobile Number", "मोबाईल क्रमांक"),
                  <NumericTextInput name="applicantMobile" required maxLength={10} variant="standard" />, { size: applicantSize })}
                {field(t("Email", "ई-मेल"),
                  <TextInput name="applicantEmail" variant="standard" />, { required: false, size: applicantSize })}
              </>)}

              {isNavin && section(t("Assessment details", "आकारणीचा तपशील"), <>
                {field(t("Assessment Type", "आकारणीचा प्रकार"),
                  <RadioGroup row name="assessmentType" value={formik.values.assessmentType} onChange={formik.handleChange}>
                    <FormControlLabel value="Individual" control={<Radio size="small" />} label={t("Individual", "वैयक्तिक")} />
                    <FormControlLabel value="Society" control={<Radio size="small" />} label={t("Society", "सोसायटी")} />
                  </RadioGroup>, { size: 12 })}
                {formik.touched.assessmentType && formik.errors.assessmentType && (
                  <Grid item xs={12} sx={{ color: "error.main", fontSize: 12 }}>{formik.errors.assessmentType}</Grid>
                )}
                {isSociety && <>
                  {field(t("Society Name", "संस्थेचे नाव"), <TextInput name="societyName" variant="standard" />)}
                  {field(t("Number of Tenements", "सदनिकांची संख्या"), <NumericTextInput name="noOfTenaments" required variant="standard" />)}
                </>}
                {field(t("Survey / Gat / Block No.", "सर्वेक्षण / गट / ब्लॉक क्रमांक"), <TextInput name="surveyGatBlockNo" variant="standard" />)}
                {field(t("Landmark", "जवळची खूण"), <TextInput name="landmark" variant="standard" />)}
                {field(t("Village", "गाव"), <TextInput name="village" variant="standard" />)}
                {field(t("Pincode", "पिनकोड"), <NumericTextInput name="pincode" required maxLength={6} variant="standard" />)}
              </>)}

              <Box sx={{ display: "flex", justifyContent: "center", pt: 1 }}>
                <FormButtons
                  isValid={false}
                  handleSubmitButtonClick={formik.submitForm}
                  resetForm={handleCancel}
                  submitBtnLabel={t("Submit", "सबमिट करा")}
                  cancelBtnLabel={t("Cancel", "रद्द करा")}
                  isSubmitIcon={false}
                  compact
                  cancelRedirect="/ProcessPropertyAssessmentApplication"
                />
              </Box>
            </Form>
          </FormikProvider>
        </Box>
      </Paper>
    </DashBoardContainer>
  );
};

export default PropertyAssessmentApplication;
