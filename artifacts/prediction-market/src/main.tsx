import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { WalletProvider } from "./contexts/WalletContext";
import { AdminProvider } from "./contexts/AdminContext";

createRoot(document.getElementById("root")!).render(
  <AdminProvider>
    <WalletProvider>
      <App />
    </WalletProvider>
  </AdminProvider>
);
