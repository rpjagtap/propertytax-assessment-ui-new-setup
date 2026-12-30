// import React, { useEffect, useMemo, useState } from "react";
// import {
//   Grid,
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableRow,
//   Button,
//   IconButton,
//   Box,
//   Typography,
//   Card,
//   CardHeader,
//   CardContent,
//   Avatar,
//   Divider,
//   TableContainer,
// } from "@mui/material";
// import { useNavigate, useSearchParams } from "react-router-dom";
// import VisibilityIcon from "@mui/icons-material/Visibility";
// import ArrowBack from "@mui/icons-material/ArrowBack";
// import PrintOutlined from "@mui/icons-material/PrintOutlined";
// import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
// import PersonOutline from "@mui/icons-material/PersonOutline";
// import ApartmentOutlined from "@mui/icons-material/ApartmentOutlined";
// import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
// import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
// import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
// import InfoOutlined from "@mui/icons-material/InfoOutlined";
// import useApiState from "../common/useApiState";
// import { showToastError } from "../common/toastHelper";
// import { getErrorMsg } from "../../utils/helpers";
// import AlertMsg from "../common/alert";
// import { getPropertyTaxBill, postForm } from "../../services/assessment-services";

// import pcmcLogo from "../../pcmc-logo.png";

// // Theme tokens (same as the application review page)
// const NAVY = "#12233F";
// const NAVY_LIGHT = "#1B3A63";
// const MINT = "#0F6E56";
// const MINT_BG = "#E1F5EE";
// const BORDER = "#D5DCE6";
// // Accent used for amounts / notes
// const ORANGE = "#E8741A";
// const ORANGE_BG = "#FFF4EA";

// const InfoRow = ({ label, value, md = 6, highlight }) => (
//   <Grid item xs={12} md={md}>
//     <Box display="flex" alignItems="flex-start">
//       <Box minWidth={160} pr={1}>
//         <Typography fontWeight={600} fontSize={14} color={NAVY}>
//           {label}:
//         </Typography>
//       </Box>
//       <Typography
//         fontSize={14}
//         sx={{
//           wordBreak: "break-word",
//           flex: 1,
//           ...(highlight && { color: ORANGE, fontWeight: 700 }),
//         }}
//       >
//         {value || "-"}
//       </Typography>
//     </Box>
//   </Grid>
// );

// const SectionCard = ({ icon, title, subtitle, children }) => (
//   <Card elevation={3} sx={{ borderRadius: 3, mb: 3, overflow: "hidden", breakInside: "avoid" }}>
//     <CardHeader
//       avatar={
//         <Avatar sx={{ bgcolor: MINT_BG, color: MINT, width: 36, height: 36 }}>
//           {icon}
//         </Avatar>
//       }
//       title={title}
//       titleTypographyProps={{ fontWeight: 700, fontSize: 16, color: NAVY }}
//       subheader={subtitle}
//       sx={{ pb: 1 }}
//     />
//     <Divider />
//     <CardContent sx={{ p: 3 }}>{children}</CardContent>
//   </Card>
// );

// const headCellSx = {
//   fontWeight: 600,
//   color: NAVY,
//   borderRight: `1px solid ${BORDER}`,
//   whiteSpace: "nowrap",
// };

// const tableSx = {
//   width: "100%",
//   minWidth: 560,
//   border: `1px solid ${BORDER}`,
//   "& td": { borderRight: `1px solid ${BORDER}` },
// };

// const PropertyTaxBill = () => {
//   const { setLoading, error, setError } = useApiState();
//   const [bill, setBill] = useState(null);
//   const [failed, setFailed] = useState(false);
//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();

//   // Same inputs the old PHP page accepted:
//   //  ?zone=18&group=1&property=295&increased=0   |  ?propertyCodeEnc=<base64(base64(id))>
//   //  ?propertyId=1180130295.00                   |  ?propertyCode=1180130295.00
//   const query = searchParams.toString();
//   const input = useMemo(() => {
//     const q = new URLSearchParams(query);
//     const g = (k) => q.get(k) || "";
//     if (g("zone") && g("group") && g("property") && g("increased")) {
//       return { zone: g("zone"), group: g("group"), property: g("property"), increased: g("increased") };
//     }
//     if (g("propertyCodeEnc")) return { propertyCode: g("propertyCodeEnc") };
//     if (g("propertyId")) return { propertyId: g("propertyId") };
//     if (g("propertyCode")) return { getPropertyCode: g("propertyCode") };
//     return null;
//   }, [query]);

//   useEffect(() => {
//     if (!input) {
//       setFailed(true);
//       setError("Property details not provided.");
//       return undefined;
//     }
//     let cancelled = false;
//     const load = async () => {
//       try {
//         setLoading(true);
//         const data = await getPropertyTaxBill(input);
//         if (cancelled) return;
//         if (data?.ok) {
//           setBill(data);
//         } else {
//           setFailed(true);
//           setError(data?.reason || "Unable to fetch property details.");
//         }
//       } catch (e) {
//         if (cancelled) return;
//         setFailed(true);
//         showToastError(getErrorMsg(e));
//         setError("Unable to load the bill. Please try again.");
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     };
//     load();
//     return () => {
//       cancelled = true;
//     };
//   }, [input, setLoading, setError]);

//   const handlePay = () => {
//     const ok = window.confirm(
//       `I checked and confirm that below Property details are correct. \n\n Property Code : ${bill.propertyId}\n Owner Name : ${bill.owner}`,
//     );
//     if (ok) postForm("pay.php", { Param: bill.pay.param });
//   };

//   const handleShowReceipt = (payment) =>
//     postForm("receipt.php", { RNo: payment.param }, "_blank");

//   // ---------- shared header band ----------
//   const headerBand = (
//     <Box
//       sx={{
//         px: 3,
//         py: 2.5,
//         mb: 3,
//         borderRadius: 3,
//         background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_LIGHT} 100%)`,
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "space-between",
//         gap: 2,
//         flexWrap: "wrap",
//         "@media print": { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" },
//       }}
//     >
//       <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
//         <Box
//           component="img"
//           src={pcmcLogo}
//           alt="पिंपरी चिंचवड महानगरपालिका लोगो"
//           sx={{ width: 56, height: 56, p: 0.5, bgcolor: "#fff", borderRadius: "50%", objectFit: "contain" }}
//         />
//         <Box>
//           <Typography sx={{ color: "#fff", fontWeight: 600, fontSize: 18 }}>
//             पिंपरी चिंचवड महानगरपालिका,पिंपरी, पुणे-४११ ०१८
//           </Typography>
//           <Typography sx={{ color: "#B8C4D6", fontSize: 13 }}>
//             (महाराष्ट्र महानगरपालिका अधिनियम चे अनुसूची प्रकरण ८ नियम ३९ प्रमाणे)
//           </Typography>
//         </Box>
//       </Box>

//       <Box className="no-print" sx={{ display: "flex", gap: 1.5 }}>
//         <Button
//           variant="outlined"
//           startIcon={<ArrowBack />}
//           onClick={() => navigate(-1)}
//           sx={{
//             color: "#fff",
//             borderColor: "rgba(255,255,255,0.5)",
//             textTransform: "none",
//             "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" },
//           }}
//         >
//           Back
//         </Button>
//         {bill && (
//           <Button
//             variant="contained"
//             startIcon={<PrintOutlined />}
//             onClick={() => window.print()}
//             sx={{ bgcolor: ORANGE, textTransform: "none", fontWeight: 600, "&:hover": { bgcolor: "#cf6513" } }}
//           >
//             प्रिंट करा
//           </Button>
//         )}
//       </Box>
//     </Box>
//   );

//   // ---------- loading / error ----------
//   if (!bill) {
//     return (
//       <Box sx={{ p: 2 }}>
//         {failed ? (
//           <>
//             {headerBand}
//             {error && <AlertMsg message={error} severity="error" onClose={() => setError("")} />}
//           </>
//         ) : (
//           <div>Loading...</div>
//         )}
//       </Box>
//     );
//   }

//   const concession = bill.concession;
//   const extraRows = concession
//     ? [
//         ["फाजील रक्कम रुपये :", concession.fajil],
//         ["सवलत रक्कम रु. / Concession Amount :", concession.online, true],
//         ["अवैध बांधकाम शास्तीची समायोजन रक्कम :", concession.illegal],
//         ["शासन आदेशानुसार उपयोगकर्ता शुल्क स्थगिती रक्कम :", concession.upbhogata],
//       ]
//     : [];

//   const numCell = { align: "right" };

//   return (
//     <Box
//       sx={{
//         p: 2,
//         "@media print": { p: 0, fontSize: 11, "& .no-print": { display: "none !important" } },
//       }}
//     >
//       {headerBand}

//       {/* ---------- Amount payable ---------- */}
//       <SectionCard
//         icon={<PaymentsOutlined fontSize="small" />}
//         title="Amount payable"
//         subtitle={`मालमत्ताकराचे बिल  |  दिनांक : ${bill.date}`}
//       >
//         <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
//           <Typography sx={{ fontSize: 34, fontWeight: 800, color: ORANGE, lineHeight: 1.1 }}>
//             ₹ {bill.pay.amount}
//           </Typography>
//           <Button
//             className="no-print"
//             variant="contained"
//             onClick={handlePay}
//             sx={{ bgcolor: NAVY, textTransform: "none", fontWeight: 600, px: 4, "&:hover": { bgcolor: NAVY_LIGHT } }}
//           >
//             {bill.pay.label}
//           </Button>
//         </Box>
//       </SectionCard>

//       {/* ---------- Property details ---------- */}
//       <SectionCard
//         icon={<HomeWorkOutlined fontSize="small" />}
//         title="मालमत्ता तपशील"
//         subtitle="Property and bill information on record"
//       >
//         <Grid container spacing={3}>
//           <InfoRow label="मालमत्ता क्रमांक" value={bill.prop} highlight />
//           <InfoRow label="बिलाचा नंबर" value={bill.bill} />
//           <InfoRow label="यु.पी.क. आयडी" value={bill.upc} />
//           <InfoRow label="झोन क्र." value={bill.zone} />
//           <InfoRow label="गट क्र." value={bill.gat} />
//           <InfoRow label="दिनांक" value={bill.date} />
//           <InfoRow label="भ्रमणध्वनी क्र. (Mobile no.)" value={bill.mobile} />
//         </Grid>
//       </SectionCard>

//       {/* ---------- Owner + bill period (two columns) ---------- */}
//       <SectionCard
//         icon={<PersonOutline fontSize="small" />}
//         title={`विभाग - ${bill.section}`}
//         subtitle="Owner, occupant, address and bill period"
//       >
//         <Grid container spacing={3}>
//           <Grid item xs={12} md={7}>
//             <Grid container spacing={2}>
//               <InfoRow md={12} label="मालकाचे नाव" value={bill.owner} highlight />
//               <InfoRow md={12} label="भोगवटाधारकाचे नाव" value={bill.occupant} />
//               <InfoRow md={12} label="मालमत्तेचा पत्ता" value={bill.address} />
//             </Grid>
//           </Grid>
//           <Grid item xs={12} md={5}>
//             <Box sx={{ bgcolor: "#FAFBFD", border: `1px solid ${BORDER}`, borderRadius: 2, p: 2 }}>
//               <Typography fontWeight={700} fontSize={14} color={NAVY} mb={1.5}>
//                 बिलाचा कालावधी
//               </Typography>
//               {bill.periods.map((p) => (
//                 <Box key={p.label} sx={{ bgcolor: "#fff", border: `1px solid ${BORDER}`, borderRadius: 1.5, px: 1.5, py: 1, mb: 1 }}>
//                   <Typography fontSize={13} color="text.secondary">
//                     {p.label}
//                   </Typography>
//                   <Typography fontSize={14} fontWeight={600}>
//                     {p.range}
//                   </Typography>
//                 </Box>
//               ))}
//             </Box>
//           </Grid>
//         </Grid>
//       </SectionCard>

//       {/* ---------- Area ---------- */}
//       <SectionCard
//         icon={<ApartmentOutlined fontSize="small" />}
//         title="क्षेत्र (बिल्टप एरिया) / करयोग्य मूल्य"
//         subtitle="Built-up area and rateable value by use"
//       >
//         <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
//           <Table size="small" sx={tableSx}>
//             <TableHead>
//               <TableRow sx={{ bgcolor: "#EEF2F7" }}>
//                 <TableCell sx={headCellSx}>-</TableCell>
//                 {bill.area.map((a) => (
//                   <TableCell key={a.name} sx={headCellSx}>
//                     {a.name}
//                   </TableCell>
//                 ))}
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               <TableRow>
//                 <TableCell sx={{ fontWeight: 600 }}>क्षेत्र (बिल्टप एरिया)</TableCell>
//                 {bill.area.map((a) => (
//                   <TableCell key={a.name}>{a.builtUp}</TableCell>
//                 ))}
//               </TableRow>
//               <TableRow>
//                 <TableCell sx={{ fontWeight: 600 }}>करयोग्य मूल्य</TableCell>
//                 {bill.area.map((a) => (
//                   <TableCell key={a.name}>{a.taxable}</TableCell>
//                 ))}
//               </TableRow>
//             </TableBody>
//           </Table>
//         </TableContainer>
//       </SectionCard>

//       {/* ---------- Tax table ---------- */}
//       <SectionCard
//         icon={<ReceiptLongOutlined fontSize="small" />}
//         title="कराचे नाव व दर %"
//         subtitle="Tax-wise demand for the bill period"
//       >
//         <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
//           <Table size="small" sx={tableSx}>
//             <TableHead>
//               <TableRow sx={{ bgcolor: "#EEF2F7" }}>
//                 <TableCell sx={{ ...headCellSx, width: "40%" }}>कराचे नाव व दर %</TableCell>
//                 {["मागील बाकी रू.", "पहिली सहामाही", "दुसरी सहामाही", "एकुण मागणी रु"].map((h) => (
//                   <TableCell key={h} sx={headCellSx} align="right">
//                     {h}
//                   </TableCell>
//                 ))}
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {bill.taxes.map((t, i) => (
//                 <TableRow key={i}>
//                   <TableCell>{t.name}</TableCell>
//                   <TableCell {...numCell}>{t.arrears}</TableCell>
//                   <TableCell {...numCell}>{t.first}</TableCell>
//                   <TableCell {...numCell}>{t.second}</TableCell>
//                   <TableCell {...numCell}>{t.total}</TableCell>
//                 </TableRow>
//               ))}

//               <TableRow sx={{ bgcolor: ORANGE_BG, "& td": { fontWeight: 700 } }}>
//                 <TableCell align="right">एकुण</TableCell>
//                 <TableCell {...numCell}>{bill.totals.arrears}</TableCell>
//                 <TableCell {...numCell}>{bill.totals.first}</TableCell>
//                 <TableCell {...numCell}>{bill.totals.second}</TableCell>
//                 <TableCell {...numCell}>{bill.totals.total}</TableCell>
//               </TableRow>

//               {extraRows.map(([label, value, accent]) => (
//                 <TableRow key={label}>
//                   <TableCell colSpan={4} align="right" sx={accent ? { color: ORANGE, fontWeight: 700 } : undefined}>
//                     {label}
//                   </TableCell>
//                   <TableCell {...numCell}>{value}</TableCell>
//                 </TableRow>
//               ))}

//               <TableRow sx={{ bgcolor: ORANGE_BG, "& td": { fontWeight: 700 } }}>
//                 <TableCell colSpan={4} align="right">
//                   ऑनलाईन भरणा रक्कम रु. / Amount to be Paid By Online:
//                 </TableCell>
//                 <TableCell {...numCell}>{bill.payOnline}</TableCell>
//               </TableRow>
//               <TableRow>
//                 <TableCell colSpan={4} align="right" sx={{ color: ORANGE, fontWeight: 700 }}>
//                   काउंटर वरील रोख / धनादेश / डीडी द्वारे भरणा रक्कम / Amount to be Paid By Cash/DD/Cheque at Cash Counter:
//                 </TableCell>
//                 <TableCell {...numCell} sx={{ fontWeight: 700 }}>
//                   {bill.payCounter}
//                 </TableCell>
//               </TableRow>
//               <TableRow>
//                 <TableCell colSpan={5} align="right" sx={{ fontWeight: 700 }}>
//                   अक्षरी रुपये : {bill.amountInWords}
//                 </TableCell>
//               </TableRow>
//             </TableBody>
//           </Table>
//         </TableContainer>
//       </SectionCard>

//       {/* ---------- Notes ---------- */}
//       <SectionCard icon={<InfoOutlined fontSize="small" />} title="टीप" subtitle="Important information about concession schemes">
//         <Box sx={{ bgcolor: ORANGE_BG, border: `1px solid ${ORANGE}`, borderLeftWidth: 5, borderRadius: 2, p: 2 }}>
//           <Typography fontSize={13.5} sx={{ mb: 1 }}>
//             टीप : 1. मालमत्ता कर सवलत योजनेचा लाभ घेणेकामी मालमत्ता कराची संपूर्ण रक्कम एक रकमी भरणा करणे आवश्यक आहे.
//           </Typography>
//           <Typography fontSize={13.5}>
//             टीप : 2. महिला, दिव्यांग, माजी सैनिक, शौर्यपदक धारक सैनिक यांचे नावे मालमत्ता असल्यास अशा मालमत्ताधारकास सवलत योजनेचा लाभ घेणेकामी www.pcmcindia.gov.in या संकेतस्थळावर नागरिक या लिंकवर Click करुन मालमत्ता कर या लिंकवर Click करावे. त्यामध्ये Apply for Concession या लिंकवर Click करुन सवलत योजनेकरिता ऑनलाईन अर्ज सादर करता येईल. यावर तपासणी अंती सवलत योजनेचा लाभ मिळेल, याची नोंद घ्यावी.:
//           </Typography>
//         </Box>
//       </SectionCard>

//       {/* ---------- Previous payments ---------- */}
//       <SectionCard
//         icon={<HistoryOutlined fontSize="small" />}
//         title="मागील भरणा तपशील / Your Previous Payments"
//         subtitle="Receipts for payments already made"
//       >
//         <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
//           <Table size="small" sx={tableSx}>
//             <TableHead>
//               <TableRow sx={{ bgcolor: "#EEF2F7" }}>
//                 {["Recipt No.", "Date", "Amount Paid", "PayMode", "Cheque / DD No"].map((h) => (
//                   <TableCell key={h} sx={headCellSx}>
//                     {h}
//                   </TableCell>
//                 ))}
//                 <TableCell sx={{ fontWeight: 600, color: NAVY }} align="center" className="no-print">
//                   Action
//                 </TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {bill.payments.length === 0 && (
//                 <TableRow>
//                   <TableCell colSpan={6} align="center">
//                     No Record Found
//                   </TableCell>
//                 </TableRow>
//               )}
//               {bill.payments.map((p) => (
//                 <TableRow key={p.receipt}>
//                   <TableCell>{p.receipt}</TableCell>
//                   <TableCell>{p.date}</TableCell>
//                   <TableCell>₹ {p.amount}</TableCell>
//                   <TableCell>{p.mode}</TableCell>
//                   <TableCell>{p.cheque}</TableCell>
//                   <TableCell align="center" className="no-print">
//                     <IconButton size="small" aria-label="Show receipt" onClick={() => handleShowReceipt(p)}>
//                       <VisibilityIcon fontSize="small" style={{ color: MINT }} />
//                     </IconButton>
//                   </TableCell>
//                 </TableRow>
//               ))}
//             </TableBody>
//           </Table>
//         </TableContainer>
//       </SectionCard>

//       <Typography align="center" fontSize={12} color="text.secondary" sx={{ pb: 2 }}>
//         www.pcmcindia.gov.in
//       </Typography>
//     </Box>
//   );
// };

// export default PropertyTaxBill;