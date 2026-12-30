import { Route, Routes } from "react-router";
import "./index.css";
import Dashboard from "./layouts/Dashboard";
import Validation from "./pages/Validation";
import JournalAudit from "./pages/JournalAudit";
import Verification from "./pages/Verification";
import TableauDeBord from "./pages/TableauDeBord";
import Encaisser from "./pages/Encaisser";
import Taxes from "./pages/Taxes";
import ContribuableFiches from "./pages/ContribuableFiches";
import Contribuables from "./pages/Contribuables";
import NouveauContribuable from "./pages/NouveauContribuable";
import Login from "./pages/Login";
import Utilisateurs from "./pages/Utilisateurs";
import Quittance from "./pages/Quittance";

export default function App() {
  return (
    <Routes>
      <Route path="verification" element={<Verification />} />
      <Route path="/contribuables/nouveau" element={<NouveauContribuable />} />
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Dashboard />}>
        <Route index element={<TableauDeBord />} />
        <Route path="/utilisateur" element={<Utilisateurs />} />
        <Route path="/contribuables" element={<Contribuables />} />
        <Route path="/encaisser/:code" element={<Encaisser />} />
        <Route path="/quittance" element={<Quittance />} />
        <Route path="/validations" element={<Validation />} />
        <Route path="/journal-audit" element={<JournalAudit />} />
        <Route path="/contribuables/:slug" element={<ContribuableFiches />} />
        <Route path="taxes" element={<Taxes />} />
        <Route path="/taxes/:id" element={<Taxes />} />
      </Route>

      {/* Connexion et inscription, avec leur navbar */}
    </Routes>
  );
}
