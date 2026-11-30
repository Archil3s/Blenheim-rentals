"use client";

import { useState } from "react";
import { GroceriesDashboard } from "@/components/groceries-dashboard";
import { FlattingDashboard } from "@/components/flatting-dashboard";
import { JobsDashboard } from "@/components/jobs-dashboard";
import { LiveJobsDashboard } from "@/components/live-jobs-dashboard";
import {
  NewRentalsDashboard,
  RentalDiscoveryTracker,
} from "@/components/new-rentals-dashboard";
import { RegionalRentalDownloads } from "@/components/regional-rental-downloads";
import { HousingSupportDashboard } from "@/components/housing-support-dashboard";
import { RentalsDashboard } from "@/components/rentals-dashboard";

type Tab = "housing-support" | "rentals" | "flatting" | "new-rentals" | "jobs" | "groceries";

export function AppDashboard() {
  const [tab, setTab] = useState<Tab>("rentals");

  const tabStyle = (active: boolean) => ({
    border: 0,
    borderRadius: 999,
    padding: "10px 18px",
    cursor: "pointer",
    fontWeight: 800,
    background: active ? "#173f2d" : "#edf3ef",
    color: active ? "white" : "#234b36",
    whiteSpace: "nowrap" as const,
  });

  return (
    <>
      <RentalDiscoveryTracker />

      <nav
        aria-label="Finder sections"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          display: "flex",
          justifyContent: "flex-start",
          gap: 8,
          padding: "10px 14px",
          overflowX: "auto",
          borderBottom: "1px solid #dce5df",
          background: "rgba(250,252,250,.96)",
          backdropFilter: "blur(12px)",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <button
          type="button"
          onClick={() => setTab("rentals")}
          aria-pressed={tab === "rentals"}
          style={tabStyle(tab === "rentals")}
        >
          🏠 Rentals
        </button>

        <button type="button" onClick={() => setTab("housing-support")} aria-pressed={tab === "housing-support"} style={tabStyle(tab === "housing-support")}>
          Housing support
        </button>

        <button
          type="button"
          onClick={() => setTab("flatting")}
          aria-pressed={tab === "flatting"}
          style={tabStyle(tab === "flatting")}
        >
          Flatting / Roomies
        </button>

        <button
          type="button"
          onClick={() => setTab("new-rentals")}
          aria-pressed={tab === "new-rentals"}
          style={tabStyle(tab === "new-rentals")}
        >
          🆕 New listings
        </button>

        <button
          type="button"
          onClick={() => setTab("jobs")}
          aria-pressed={tab === "jobs"}
          style={tabStyle(tab === "jobs")}
        >
          💼 Jobs
        </button>

        <button
          type="button"
          onClick={() => setTab("groceries")}
          aria-pressed={tab === "groceries"}
          style={tabStyle(tab === "groceries")}
        >
          🛒 Supermarkets
        </button>
      </nav>

      {tab === "rentals" && (
        <>
          <RegionalRentalDownloads />
          <RentalsDashboard />
        </>
      )}
      {tab === "housing-support" && <HousingSupportDashboard />}
      {tab === "flatting" && <FlattingDashboard />}
      {tab === "new-rentals" && <NewRentalsDashboard onOpenRentals={() => setTab("rentals")} />}
      {tab === "jobs" && (
        <>
          <LiveJobsDashboard />
          <JobsDashboard />
        </>
      )}
      {tab === "groceries" && <GroceriesDashboard />}
    </>
  );
}
