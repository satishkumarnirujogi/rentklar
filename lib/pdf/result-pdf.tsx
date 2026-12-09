import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Finding } from "@/lib/schemas/finding";
import type { RuleBillItem } from "@/lib/rules/types";

export interface ResultPdfItemSummary {
  item: RuleBillItem;
  status: Finding["status"];
  verdict: string;
}

export interface ResultPdfFindingSummary {
  finding: Finding;
  summary: string;
  explanation: string;
}

export interface ResultPdfProps {
  periodStart: string;
  periodEnd: string;
  receivedOn: string;
  objectionDeadline: string;
  totalCostEur: number;
  advancesPaidEur: number;
  balanceEur: number;
  savingsUpToEur: number;
  perM2Month: number | null;
  findings: ResultPdfFindingSummary[];
  items: ResultPdfItemSummary[];
}

const STATUS_STYLE = {
  likely_error: { label: "LIKELY ERROR", bg: "#FDEEEE", color: "#C93B3B", border: "#C93B3B" },
  check: { label: "WORTH CHECKING", bg: "#FDF6E6", color: "#C98A00", border: "#C98A00" },
  fine: { label: "LOOKS FINE", bg: "#EDF7F2", color: "#1E8E5A", border: "#1E8E5A" },
} as const;

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingHorizontal: 34,
    paddingBottom: 48,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1A1A1A",
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: "#1F4FD8",
    paddingBottom: 10,
    marginBottom: 14,
  },
  brand: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#1F4FD8" },
  subtitle: { fontSize: 10, color: "#6B6B6B" },
  heroBox: {
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderRadius: 6,
    padding: 14,
    marginBottom: 12,
    backgroundColor: "#FAFAF7",
  },
  heroTitle: { fontSize: 15, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  heroDates: { fontSize: 9, color: "#6B6B6B", marginBottom: 10 },
  metricsGrid: { flexDirection: "row", gap: 8 },
  metricBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    padding: 7,
  },
  metricLabel: { fontSize: 8, color: "#6B6B6B", marginBottom: 2 },
  metricVal: { fontSize: 11, fontFamily: "Helvetica-Bold", color: "#1A1A1A" },
  legendBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderRadius: 6,
    padding: 9,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendText: { fontSize: 8.5, color: "#6B6B6B" },
  pill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 4,
    borderWidth: 0.75,
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginTop: 10,
    marginBottom: 6,
    color: "#1A1A1A",
  },
  findingCard: {
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderLeftWidth: 3.5,
    borderRadius: 5,
    padding: 9,
    marginBottom: 7,
    backgroundColor: "#FFFFFF",
  },
  findingHead: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 4 },
  findingSummary: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#1A1A1A", flex: 1 },
  cardBody: { fontSize: 9, color: "#6B6B6B", lineHeight: 1.4 },
  legalRef: { fontSize: 8, color: "#1F4FD8", marginTop: 4 },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E0",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableRowAlt: { backgroundColor: "#FAFAF7" },
  itemLeft: { width: "56%", paddingRight: 8 },
  itemMid: { width: "24%", alignItems: "flex-start" },
  itemRight: { width: "20%", alignItems: "flex-end" },
  itemName: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "#1A1A1A" },
  itemSub: { fontSize: 8.5, color: "#6B6B6B", marginTop: 1 },
  limitsBox: { marginTop: 12 },
  disclaimer: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E5E5E0",
    fontSize: 8.5,
    color: "#6B6B6B",
    lineHeight: 1.35,
  },
  pageFooter: {
    position: "absolute",
    bottom: 20,
    left: 34,
    right: 34,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#6B6B6B",
  },
});

function StatusPill({ status }: { status: Finding["status"] }) {
  const s = STATUS_STYLE[status];
  return (
    <Text style={[styles.pill, { backgroundColor: s.bg, color: s.color, borderColor: s.border }]}>
      {s.label}
    </Text>
  );
}

/** Visually structured A4 PDF report with page-break protection, colored pills, and legend. */
export function ResultPdfDocument(props: ResultPdfProps) {
  const isClean = props.savingsUpToEur <= 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <Text style={styles.brand}>RentKlar</Text>
          <Text style={styles.subtitle}>Nebenkosten Check Report</Text>
        </View>

        <View style={styles.heroBox} wrap={false}>
          <Text style={[styles.heroTitle, { color: isClean ? "#1E8E5A" : "#C93B3B" }]}>
            {isClean
              ? "Looks fine: 0.00 EUR flagged"
              : `You may be overcharged up to ${props.savingsUpToEur.toFixed(2)} EUR`}
          </Text>
          <Text style={styles.heroDates}>
            Period: {props.periodStart} to {props.periodEnd}  |  Received: {props.receivedOn}  |  Objection deadline: {props.objectionDeadline}
          </Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Total costs</Text>
              <Text style={styles.metricVal}>{props.totalCostEur.toFixed(2)} EUR</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Advances paid</Text>
              <Text style={styles.metricVal}>{props.advancesPaidEur.toFixed(2)} EUR</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Balance</Text>
              <Text style={styles.metricVal}>{props.balanceEur.toFixed(2)} EUR</Text>
            </View>
            {props.perM2Month !== null && (
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Avg / m² / month</Text>
                <Text style={styles.metricVal}>{props.perM2Month.toFixed(2)} EUR</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.legendBox} wrap={false}>
          <View style={styles.legendItem}>
            <StatusPill status="likely_error" />
            <Text style={styles.legendText}>Clear rule mismatch or unbillable cost</Text>
          </View>
          <View style={styles.legendItem}>
            <StatusPill status="check" />
            <Text style={styles.legendText}>Unusual or estimated, ask landlord</Text>
          </View>
          <View style={styles.legendItem}>
            <StatusPill status="fine" />
            <Text style={styles.legendText}>No issues found</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Automated Rule Findings</Text>
        {props.findings.length === 0 ? (
          <View style={[styles.findingCard, { borderLeftColor: "#1E8E5A" }]} wrap={false}>
            <View style={styles.findingHead}>
              <StatusPill status="fine" />
              <Text style={styles.findingSummary}>All 8 checks passed</Text>
            </View>
            <Text style={styles.cardBody}>
              None of our 8 automated checks flagged an issue on the confirmed numbers.
            </Text>
          </View>
        ) : (
          props.findings.map((entry, idx) => (
            <View
              key={`${entry.finding.ruleId}-${idx}`}
              style={[styles.findingCard, { borderLeftColor: STATUS_STYLE[entry.finding.status].border }]}
              wrap={false}
            >
              <View style={styles.findingHead}>
                <StatusPill status={entry.finding.status} />
                <Text style={styles.findingSummary}>{entry.summary}</Text>
              </View>
              <Text style={styles.cardBody}>{entry.explanation}</Text>
              <Text style={styles.legalRef}>Legal basis: {entry.finding.legalRef}</Text>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Confirmed Cost Items</Text>
        {props.items.map((entry, idx) => (
          <View key={idx} style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]} wrap={false}>
            <View style={styles.itemLeft}>
              <Text style={styles.itemName}>{entry.item.nameEn}</Text>
              <Text style={styles.itemSub}>
                {entry.status === "fine"
                  ? entry.item.nameDe
                  : `${entry.item.nameDe} (${entry.verdict})`}
              </Text>
            </View>
            <View style={styles.itemMid}>
              <StatusPill status={entry.status} />
            </View>
            <View style={styles.itemRight}>
              <Text style={styles.itemName}>{entry.item.tenantShareEur.toFixed(2)} EUR</Text>
            </View>
          </View>
        ))}

        <View style={styles.limitsBox} wrap={false}>
          <Text style={styles.sectionTitle}>What we could not check</Text>
          <Text style={styles.cardBody}>
            • Underlying landlord invoices or receipts (Belege){"\n"}
            • Physical meter readings at your building{"\n"}
            • Whether local market prices are reasonable
          </Text>
          <Text style={styles.disclaimer}>
            This report is general information, not legal advice. For disputes, contact a
            tenants&apos; association (Mieterverein).
          </Text>
        </View>

        <View style={styles.pageFooter} fixed>
          <Text>RentKlar · Nebenkosten Check Report</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
