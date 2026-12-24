import React from "react";
import { Box, Container, Typography } from "@mui/material";
import PCMCHeader from "../layout/pcmc-header";
import PoweredByFooter from "../layout/powered-by-footer";
import { useNavigate } from "react-router-dom";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import HomeWorkRoundedIcon from "@mui/icons-material/HomeWorkRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import TrackChangesRoundedIcon from "@mui/icons-material/TrackChangesRounded";
import PersonSearchRoundedIcon from "@mui/icons-material/PersonSearchRounded";
import HowToRegRoundedIcon from "@mui/icons-material/HowToRegRounded";

const services = [
  ["बिल भरा", "View / Pay Bill", "1-april-bill", AccountBalanceWalletRoundedIcon, "#0891b2"],
  ["दिनांक 1 एप्रिल रोजीचे बिल पहा", "View / Download Bill", "1-april-bill", ReceiptLongRoundedIcon, "#7c3aed"],
  ["मालमत्ता हस्तांतरण / विभाजन", "Property Transfer / Split", "PropertyTransfer", HomeWorkRoundedIcon, "#ef4444"],
  ["मिळकत उतारा", "Property Abstract", "assessment-document", DescriptionRoundedIcon, "#8b5cf6"],
  ["मालमत्ता करातील विविध सवलती", "Property Tax Concession", "CitizenConcessionApplication", LocalOfferRoundedIcon, "#f97316"],
  ["मिळकत कर NOC", "Property Tax NOC", "PropertyType", VerifiedRoundedIcon, "#eab308"],
  ["अर्ज स्थिती पहा", "Track Application", "TrackPropertyApplication", TrackChangesRoundedIcon, "#06b6d4"],
  ["अवैध बांधकाम शास्ती माफी प्रमाणपत्र", "Illegal Construction Penalty Waiver Certificate", "AdditionalConstructedProperty", VerifiedRoundedIcon, "#6366f1"],
  ["माझी मिळकत माझी आकारणी", "Self Assessment", "PropertyAssessmentDashboardGP", PersonSearchRoundedIcon, "#f97316"],
  ["Track Property Transfer Application", "Track Application", "TrackPropertyApplication", TrackChangesRoundedIcon, "#0891b2"],
  ["नाव पत्त्यामधील किरकोळ दुरुस्ती बाबत अर्ज(हस्तांतरण वगळता)", "Name or address spelling and Mobile Number change application", "PropertyContactChange", HowToRegRoundedIcon, "#2563eb"],
];

export default function CitizenServices() {
  const navigate = useNavigate();

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#fff" }}>
      <PCMCHeader />
      <Box sx={{ flex: 1, py: { xs: 2, md: 4 } }}>
      <Box sx={{ display: "none" }}>
        <Box component="img" src="/pcmclogo.jpeg" alt="Pimpri Chinchwad Municipal Corporation logo" sx={{ width: { xs: 84, md: 108 }, height: { xs: 84, md: 108 }, objectFit: "contain", flexShrink: 0 }} />
        <Box>
          <Typography sx={{ color: "#263238", fontWeight: 800, fontSize: { xs: 22, md: 34 }, lineHeight: 1.25 }}>पिंपरी चिंचवड महानगरपालिका पिंपरी - ४११०१८</Typography>
          <Typography sx={{ color: "#263238", fontWeight: 800, fontSize: { xs: 18, md: 28 }, lineHeight: 1.3 }}>कर आकारणी व कर संकलन विभाग</Typography>
          <Typography sx={{ color: "#263238", fontWeight: 700, mt: 0.5, fontSize: { xs: 13, md: 16 } }}>Help-line Number - 8888006666&nbsp;&nbsp;Email- ptax@pcmcindia.gov.in</Typography>
        </Box>
      </Box>
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", justifyContent: "center", mb: { xs: 2, md: 3 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box component="svg" viewBox="0 0 48 48" role="img" aria-label="Citizen Services logo" sx={{ width: 44, height: 44, p: 0.75, boxSizing: "border-box", borderRadius: 2.5, color: "#fff", background: "linear-gradient(145deg, #0e7490, #102a43)", boxShadow: "0 5px 14px rgba(14, 116, 144, 0.3)", transition: "transform .35s ease, box-shadow .35s ease", transformStyle: "preserve-3d", "&:hover": { transform: "perspective(500px) rotateY(12deg) rotateX(-6deg) translateY(-2px)", boxShadow: "0 9px 20px rgba(14, 116, 144, 0.4)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } }}>
              <path d="M24 5 7 13v3h34v-3L24 5Zm-13 14v13h5V19h-5Zm10 0v13h6V19h-6Zm11 0v13h5V19h-5ZM6 35v4h36v-4H6Z" fill="currentColor" />
              <circle cx="24" cy="26" r="3" fill="#0e7490" />
              <circle cx="16.5" cy="30" r="2.2" fill="#0e7490" />
              <circle cx="31.5" cy="30" r="2.2" fill="#0e7490" />
              <path d="M19.5 34c.3-2.1 2.1-3.5 4.5-3.5s4.2 1.4 4.5 3.5m-15 0c.2-1.6 1.4-2.7 3.1-2.9m13.8 0c1.7.2 2.9 1.3 3.1 2.9" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </Box>
            <Typography component="h1" sx={{ color: "#102a43", fontWeight: 800, fontSize: { xs: 20, sm: 24 }, lineHeight: 1.2, letterSpacing: "0.01em" }}>
              Citizen Services
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 275px), 275px))", justifyContent: "center", gridAutoRows: "1fr", gap: { xs: 1.5, md: 2.5 }, px: { xs: 0, sm: 1 } }}>
        {services.map(([title, subtitle, route, Icon, color]) => (
            <Box key={`${title}-${route}`} onClick={route === "CitizenConcessionApplication" ? () => navigate("/CitizenConcessionApplication") : undefined} role={route === "CitizenConcessionApplication" ? "button" : undefined} tabIndex={route === "CitizenConcessionApplication" ? 0 : undefined} sx={{ minWidth: 0, minHeight: 72, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 1.5, p: 1, border: "1px solid #d5dfeb", borderRadius: 2, cursor: route === "CitizenConcessionApplication" ? "pointer" : "default", background: "linear-gradient(145deg, #ffffff, #f4f8fd)", boxShadow: "0 3px 12px rgba(16, 42, 67, 0.07)", transition: "transform .2s ease, box-shadow .2s ease, border-color .2s ease", "&:hover": { ...(route === "CitizenConcessionApplication" ? { transform: "translateY(-2px)", borderColor: color, boxShadow: `0 8px 20px ${color}24` } : {}), "& .service-icon": { transform: "rotateY(16deg) rotateX(-8deg) scale(1.08)", boxShadow: `0 9px 18px ${color}55` } }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover .service-icon": { transform: "none" } } }}>
              <Box className="service-icon" sx={{ width: subtitle === "View / Pay Bill" ? 58 : 48, height: 48, flex: subtitle === "View / Pay Bill" ? "0 0 58px" : "0 0 48px", display: "grid", placeItems: "center", borderRadius: 2, color: "#fff", background: subtitle === "View / Pay Bill" ? "transparent" : `linear-gradient(135deg, ${color}, #102a43)`, boxShadow: subtitle === "View / Pay Bill" ? "none" : `0 5px 12px ${color}35`, perspective: 600, transformStyle: "preserve-3d", transition: "transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease" }}>
                {subtitle === "View / Pay Bill" ? (
                  <Box component="svg" viewBox="0 0 100 80" role="img" aria-label="Bill, payment card, and Indian rupee coin" sx={{ width: 62, height: 54, overflow: "visible", filter: "drop-shadow(0 3px 3px rgba(16,42,67,.2))", transform: "translateZ(8px)" }}>
                    <defs>
                      <linearGradient id="bill-purple" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7c3aed" /><stop offset="1" stopColor="#1e1b4b" /></linearGradient>
                      <linearGradient id="paper-purple" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f3e8ff" /><stop offset="1" stopColor="#ddd6fe" /></linearGradient>
                      <linearGradient id="rupee-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fde047" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
                    </defs>
                    <rect x="20" y="5" width="62" height="69" rx="8" fill="url(#bill-purple)" />
                    <path d="M27 12h48v54H27z" fill="url(#paper-purple)" />
                    <path d="M34 23h31M34 31h27M34 39h30M34 47h20" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                    <rect x="52" y="28" width="43" height="25" rx="6" fill="#6d28d9" />
                    <circle cx="60" cy="36" r="3" fill="#fde047" />
                    <rect x="57" y="43" width="32" height="4" rx="2" fill="#e9d5ff" />
                    <circle cx="24" cy="53" r="17" fill="#facc15" />
                    <circle cx="24" cy="53" r="13" fill="url(#rupee-gold)" stroke="#f59e0b" strokeWidth="1.5" />
                    <text x="24" y="59" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="18" fill="#fff">₹</text>
                  </Box>
                ) : <Icon sx={{ fontSize: 26, transform: "translateZ(8px)" }} />}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ color: "#102a43", fontWeight: 700, fontSize: 13, lineHeight: 1.4, overflowWrap: "anywhere" }}>{title}</Typography>
                <Typography sx={{ color: "#526579", fontWeight: 500, mt: 0.25, fontSize: 11, lineHeight: 1.4, overflowWrap: "anywhere" }}>{subtitle}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Container>
      </Box>
      <PoweredByFooter />
    </Box>
  );
}
