"use client";
import React from "react";

export function Tabs({ children }: { children: React.ReactNode }) {
  return <div style={{ border: "1px solid #ccc", borderRadius: "8px", padding: "10px" }}>{children}</div>;
}

export function TabsList({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>{children}</div>;
}

export function TabsTrigger({ children }: { children: React.ReactNode }) {
  return (
    <button style={{ padding: "6px 12px", border: "1px solid #ccc", borderRadius: "6px", cursor: "pointer" }}>
      {children}
    </button>
  );
}

export function TabsContent({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: "10px" }}>{children}</div>;
}

export default Tabs;
