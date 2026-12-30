// import React, { useState } from "react";
// import { Alert, Box, Button, InputAdornment, TextField, Typography } from "@mui/material";
// import LoginOutlined from "@mui/icons-material/LoginOutlined";
// import Replay from "@mui/icons-material/Replay";
// import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
// import { useNavigate } from "react-router-dom";
// import PCMCHeader from "../layout/pcmc-header";
// import PoweredByFooter from "../layout/powered-by-footer";

// const palette = { marigold: "#E8A33D", teal: "#2F8F9D", paper: "#F7F7F5", ink: "#1F2430", inkMuted: "#6B7280" };
// const fontDisplay = "'Georgia', 'Iowan Old Style', 'Palatino Linotype', serif";
// const fontBody = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
// const fieldSx = { "& .MuiOutlinedInput-root": { borderRadius: 1.5, bgcolor: "rgba(255,255,255,0.65)", "&.Mui-focused fieldset": { borderColor: palette.teal } }, "& .MuiInputLabel-root.Mui-focused": { color: palette.teal } };

// const UserLogin = () => {
//   const navigate = useNavigate();
//   const [identifier, setIdentifier] = useState("");
//   const [error, setError] = useState("");

//   const handleSubmit = (event) => {
//     event.preventDefault();
//     if (!identifier.trim()) { setError("Please enter your mobile number or property number."); return; }
//     setError("");
//     navigate("/user-login/verify-otp", { state: { identifier: identifier.trim() } });
//   };

//   return (
//     <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
//       <PCMCHeader />
//       <Box sx={{ flex: 1, bgcolor: palette.paper, backgroundImage: "radial-gradient(circle at 18% 20%, rgba(18,35,64,0.10) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(232,163,61,0.12) 0%, transparent 40%)", display: "flex", alignItems: "center", justifyContent: "center", py: { xs: 3, md: 4 }, px: 2, fontFamily: fontBody }}>
//         <Box component="form" noValidate onSubmit={handleSubmit} sx={{ width: "100%", maxWidth: 480, borderRadius: 3, px: { xs: 3, md: 5 }, py: { xs: 4, md: 5 }, bgcolor: "rgba(255,255,255,0.72)", backdropFilter: "blur(20px) saturate(160%)", WebkitBackdropFilter: "blur(20px) saturate(160%)", border: "1px solid rgba(255,255,255,0.6)", boxShadow: "0 20px 60px -20px rgba(18,35,64,0.35), inset 0 1px 0 rgba(255,255,255,0.6)" }}>
//           <Typography sx={{ fontFamily: fontDisplay, fontWeight: 600, fontSize: 26, color: palette.ink }}>User Login</Typography>
//           <Typography sx={{ fontSize: 13.5, color: palette.inkMuted, mt: 0.5, mb: 3 }}>Enter your mobile number or property number to continue.</Typography>
//           {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 1.5 }}>{error}</Alert>}
//           <TextField autoFocus required fullWidth label="Mobile Number / Property Number" value={identifier} onChange={(event) => { setIdentifier(event.target.value); setError(""); }} InputProps={{ startAdornment: <InputAdornment position="start"><HomeWorkOutlined sx={{ color: palette.inkMuted, fontSize: 20 }} /></InputAdornment> }} sx={fieldSx} />
//           <Button type="submit" fullWidth variant="contained" disabled={!identifier.trim()} endIcon={<LoginOutlined />} sx={{ mt: 2.5, bgcolor: palette.marigold, color: "#fff", fontWeight: 600, fontSize: 15, borderRadius: 1.5, py: 1.1, boxShadow: "none", "&:hover": { bgcolor: "#D8922E" }, "&.Mui-disabled": { bgcolor: "#EFE3CB", color: "#A99566" } }}>Continue</Button>
//           <Button type="button" fullWidth variant="outlined" endIcon={<Replay />} onClick={() => { setIdentifier(""); setError(""); }} sx={{ mt: 1.5, fontSize: 15, borderRadius: 1.5, py: 1.1, borderColor: "rgba(18,35,64,0.25)", color: palette.ink }}>Reset</Button>
//         </Box>
//       </Box>
//       <PoweredByFooter />
//     </Box>
//   );
// };

// export default UserLogin;
