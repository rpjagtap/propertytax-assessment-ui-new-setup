import React from "react";
import PropTypes from "prop-types";
import { Button, Stack } from "@mui/material";
// import { Receipt } from "@mui/icons-material";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { labels } from "../../lang/labels";

const FormButtons = ({
  isValid,
  handleSubmitButtonClick,
  resetForm,
  submitBtnLabel,
  isSubmitIcon = true,
  cancelRedirect = "/home",
  cancelBtnLabel,
  afterCancel,
  compact = false,
}) => {
  const lang = useSelector((state) => state.userDetails.lang);

  const navigate = useNavigate();
  return (
    <Stack
      spacing={compact ? 1 : 2}
      direction={{ xs: "column", sm: "row" }} // column for mobile, row for larger screens
      sx={{ width: { xs: "100%", sm: "100%", md: "auto" }, alignItems: compact ? "center" : undefined }}
      justifyContent={{ sm: "center" }}
    >
      <Button
        variant="contained"
        size="small"
        sx={compact ? { minWidth: 104, minHeight: 38, px: 1.5, py: 0.5, whiteSpace: "nowrap", lineHeight: 1.2 } : undefined}
        disabled={isValid}
        // endIcon={isSubmitIcon && <Receipt />}
        onClick={handleSubmitButtonClick}
      >
        {submitBtnLabel || "Submit"}
      </Button>
      <Button
        variant="contained"
        size="small"
        sx={compact ? { minWidth: 104, minHeight: 38, px: 1.5, py: 0.5, whiteSpace: "nowrap", lineHeight: 1.2 } : undefined}
        onClick={resetForm}
        color="warning"
        endIcon={<RestartAltIcon />}
      >
        {labels.Reset[lang]}
      </Button>
      <Button
        variant="contained"
        size="small"
        sx={compact ? { minWidth: 104, minHeight: 38, px: 1.5, py: 0.5, whiteSpace: "nowrap", lineHeight: 1.2 } : undefined}
        onClick={() => navigate(cancelRedirect)}
      >
        {cancelBtnLabel || labels.Cancel[lang]}
      </Button>
      {afterCancel}
    </Stack>
  );
};

FormButtons.propTypes = {
  isValid: PropTypes.bool.isRequired,
  handleSubmitButtonClick: PropTypes.func.isRequired,
  resetForm: PropTypes.func.isRequired,
  submitBtnLabel: PropTypes.string,
  isSubmitIcon: PropTypes.bool,
  cancelRedirect: PropTypes.string, 
  cancelBtnLabel: PropTypes.string,
  afterCancel: PropTypes.node,
  compact: PropTypes.bool,
};

export default FormButtons;
