import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./style.css";
import { RouterProvider } from "react-router-dom";
import router from "./router.jsx";
import { AuthContextProvider } from "./context/AuthContext.jsx";
import { SettingsContextProvider } from "./context/SettingsContext.jsx";

createRoot(document.getElementById('root')).render(

    <StrictMode>
        <AuthContextProvider>
            <SettingsContextProvider>
                <RouterProvider router={router} />
            </SettingsContextProvider>
        </AuthContextProvider>
    </StrictMode>

);