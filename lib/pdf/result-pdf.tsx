import React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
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
  perM2Month: number;
  findings: ResultPdfFindingSummary[];
  items: ResultPdfItemSummary[];
}

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1A1A1A",
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E0",
    paddingBottom: 10,
    marginBottom: 16,
  },
  brand: { fontSize: 16, fontFamily: "Helvetica-Bold", color: "#1F4FD8" },
  subtitle: { fontSize: 10, color: "#6B6B6B" },
  heroBox: {
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderRadius: 6,
    padding: 12,
    marginBottom: 14,
    backgroundColor: "#FAFAF7",
  },
  heroTitle: { fontSize: 15, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    fontSize: 9,
    color: "#6B6B6B",
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginTop: 12,
    marginBottom: 6,
  },
  card: {
    borderWidth: 1,
    borderColor: "#E5E5E0",
    borderRadius: 4,
    padding: 8,
    marginBottom: 6,
  },
  cardTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  cardBody: { fontSize: 9, color: "#6B6B6B", lineHeight: 1.35 },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E0",
    paddingVertical: 5,
  },
  disclaimer: {
    marginTop: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E5E5E0",
    fontSize: 8.5,
    color: "#6B6B6B",
  },
});

function statusLabel(status: Finding["status"]): string {
  if (status === "likely_error") return "LIKELY ERROR";
  if (status === "check") return "WORTH CHECKING";
  return "LOOKS FINE";
}

/** A4 PDF report mirroring Screen 5 findings and limits. */
export function ResultPdfDocument(props: ResultPdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>RentKlar</Text>
          <Text style={styles.subtitle}>Nebenkosten Check Report</Text>
        </View>

        <View style={styles.heroBox}>
          <Text style={styles.heroTitle}>
            {props.savingsUpToEur > 0
              ? `You may be overcharged up to ${props.savingsUpToEur.toFixed(2)} EUR`
              : "Looks fine — 0.00 EUR flagged"}
          </Text>
          <Text style={styles.cardBody}>
            Billing period: {props.periodStart} to {props.periodEnd} | Bill received:{" "}
            {props.receivedOn} | Objection deadline: {props.objectionDeadline}
          </Text>
          <View style={styles.metaRow}>
            <Text>Total costs: {props.totalCostEur.toFixed(2)} EUR</Text>
            <Text>Advances: {props.advancesPaidEur.toFixed(2)} EUR</Text>
            <Text>Balance: {props.balanceEur.toFixed(2)} EUR</Text>
            <Text>Avg/m2/mo: {props.perM2Month.toFixed(2)} EUR</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Findings</Text>
        {props.findings.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>LOOKS FINE</Text>
            <Text style={styles.cardBody}>
              None of our 8 automated checks flagged an issue on the confirmed numbers.
            </Text>
          </View>
        ) : (
          props.findings.map((entry, idx) => (
            <View key={`${entry.finding.ruleId}-${idx}`} style={styles.card}>
              <Text style={styles.cardTitle}>
                [{statusLabel(entry.finding.status)}] {entry.summary} ({entry.finding.legalRef})
              </Text>
              <Text style={styles.cardBody}>{entry.explanation}</Text>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Confirmed Cost Items</Text>
        {props.items.map((entry, idx) => (
          <View key={idx} style={styles.tableRow}>
            <View style={{ width: "70%" }}>
              <Text>
                {entry.item.nameEn} ({entry.item.nameDe}) — {statusLabel(entry.status)}
              </Text>
              <Text style={styles.cardBody}>{entry.verdict}</Text>
            </View>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {entry.item.tenantShareEur.toFixed(2)} EUR
            </Text>
          </View>
        ))}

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
      </Page>
    </Document>
  );
}
