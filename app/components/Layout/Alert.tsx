import React from "react";

/** Something went wrong or needs attention. Sits on the big colour field. */
const Alert = ({children, role = "alert"}: { children: React.ReactNode, role?: "alert" | "status" }) => (
    <p role={role} className="rounded-xl bg-on-field px-4 py-3 font-medium text-field">{children}</p>
);

export default Alert;
