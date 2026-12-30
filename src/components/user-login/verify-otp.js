// import React, { useEffect, useState } from "react";
// import { Alert, Box, Button, InputAdornment, TextField, Typography } from "@mui/material";
// import ShieldOutlined from "@mui/icons-material/ShieldOutlined";
// import CheckCircle from "@mui/icons-material/CheckCircle";
// import Refresh from "@mui/icons-material/Refresh";
// import { useLocation, useNavigate } from "react-router-dom";
// import PCMCHeader from "../layout/pcmc-header";
// import PoweredByFooter from "../layout/powered-by-footer";

// const palette = { navy: "#122340", marigold: "#E8A33D", teal: "#2F8F9D", paper: "#F7F7F5", ink: "#1F2430", inkMuted: "#6B7280" };
// const fontDisplay = "'Georgia', 'Iowan Old Style', 'Palatino Linotype', serif";
// const fontBody = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// const UserVerifyOtp = () => {
//   const navigate = useNavigate();
//   const { state } = useLocation();
//   const [otp, setOtp] = useState("");
//   const [seconds, setSeconds] = useState(45);
//   const [error, setError] = useState("");

//   useEffect(() => { if (!state?.identifier) navigate("/user-login", { replace: true }); }, [navigate, state]);
//   useEffect(() => {
//     if (seconds <= 0) return undefined;
//     const timer = setInterval(() => setSeconds((current) => current - 1), 1000);
//     return () => clearInterval(timer);
//   }, [seconds]);

//   const handleVerify = (event) => {
//     event.preventDefault();
//     if (otp.trim().length < 4) { setError("Please enter the OTP sent to your registered mobile number."); return; }
//     setError("OTP verification service is not configured yet.");
//   };
//   const handleResend = () => { setSeconds(45); setError(""); /* Connect resend-OTP API here. */ };

//   return (
//     <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
//       <PCMCHeader />
//       <Box sx={{ flex: 1, bgcolor: palette.paper, backgroundImage: "radial-gradient(circle at 18% 20%, rgba(18,35,64,0.10) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(232,163,61,0.12) 0%, transparent 40%)", display: "flex", alignItems: "center", justifyContent: "center", py: { xs: 3, md: 4 }, px: 2, fontFamily: fontBody }}>
//         <Box component="form" noValidate onSubmit={handleVerify} sx={{ width: "100%", maxWidth: 480, borderRadius: 3, overflow: "hidden", bgcolor: "rgba(255,255,255,0.72)", backdropFilter: "blur(20px) saturate(160%)", WebkitBackdropFilter: "blur(20px) saturate(160%)", border: "1px solid rgba(255,255,255,0.6)", boxShadow: "0 20px 60px -20px rgba(18,35,64,0.35), inset 0 1px 0 rgba(255,255,255,0.6)" }}>
//           <Box sx={{ background: `linear-gradient(90deg, ${palette.navy} 0%, #0B1729 100%)`, color: "#fff", px: { xs: 3, md: 4 }, py: 2.5 }}>
//             <Typography sx={{ fontFamily: fontDisplay, fontWeight: 600, fontSize: 23 }}>Verify OTP</Typography>
//             <Typography sx={{ fontSize: 13, color: "rgba(255,255,255,0.68)", mt: 0.5 }}>Enter the OTP sent to your registered mobile number.</Typography>
//           </Box>
//           <Box sx={{ px: { xs: 3, md: 4 }, py: { xs: 3, md: 4 } }}>
//             {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 1.5 }}>{error}</Alert>}
//             <TextField autoFocus required fullWidth label="Enter OTP" value={otp} onChange={(event) => { setOtp(event.target.value); setError(""); }} inputProps={{ inputMode: "numeric", maxLength: 6 }} InputProps={{ startAdornment: <InputAdornment position="start"><ShieldOutlined sx={{ color: palette.inkMuted, fontSize: 20 }} /></InputAdornment> }} sx={{ "& .MuiOutlinedInput-root": { borderRadius: 1.5, bgcolor: "rgba(255,255,255,0.65)", "&.Mui-focused fieldset": { borderColor: palette.teal } }, "& .MuiInputLabel-root.Mui-focused": { color: palette.teal } }} />
//             <Button type="submit" fullWidth variant="contained" disabled={!otp.trim()} endIcon={<CheckCircle />} sx={{ mt: 2.5, bgcolor: palette.marigold, color: "#fff", fontWeight: 600, fontSize: 15, borderRadius: 1.5, py: 1.1, boxShadow: "none", "&:hover": { bgcolor: "#D8922E" }, "&.Mui-disabled": { bgcolor: "#EFE3CB", color: "#A99566" } }}>Verify OTP</Button>
//             <Button type="button" fullWidth variant="outlined" disabled={seconds > 0} onClick={handleResend} endIcon={<Refresh />} sx={{ mt: 1.5, fontSize: 15, borderRadius: 1.5, py: 1.1, borderColor: "rgba(18,35,64,0.25)", color: palette.ink }}>{seconds > 0 ? `Resend OTP in ${seconds} seconds` : "Resend OTP"}</Button>
//           </Box>
//         </Box>
//       </Box>
//       <PoweredByFooter />
//     </Box>
//   );
// };

// export default UserVerifyOtp;
