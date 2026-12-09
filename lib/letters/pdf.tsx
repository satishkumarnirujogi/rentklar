import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { BuiltLetter } from "./types";

/**
 * DIN 5008 Form B A4 layout (points: 1 mm = 2.83465 pt).
 * Address window: left 25mm (~71pt), top 45mm (~128pt), width 85mm (~241pt).
 */
const styles = StyleSheet.create({
  page: {
    width: "210mm",
    height: "297mm",
    paddingLeft: "25mm",
    paddingRight: "20mm",
    paddingTop: "20mm",
    paddingBottom: "20mm",
    fontFamily: "Helvetica",
    fontSize: 10.5,
    lineHeight: 1.45,
    color: "#1A1A1A",
    backgroundColor: "#FFFFFF",
  },
  senderHeader: {
    minHeight: "20mm",
    fontSize: 9,
    color: "#4A4A4A",
  },
  addressWindow: {
    marginTop: "5mm",
    width: "85mm",
    minHeight: "40mm",
  },
  returnLine: {
    fontSize: 7.5,
    textDecoration: "underline",
    color: "#4A4A4A",
    marginBottom: 4,
  },
  recipient: {
    fontSize: 10.5,
    lineHeight: 1.35,
  },
  dateRow: {
    marginTop: "8mm",
    alignItems: "flex-end",
    marginBottom: "8mm",
  },
  subject: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginBottom: 14,
    lineHeight: 1.35,
  },
  paragraph: {
    marginBottom: 10,
  },
});

/** Renders a DIN 5008 Form B German PDF letter ready for window envelopes. */
export function LetterPdfDocument({ letter }: { letter: BuiltLetter }) {
  const oneLineSender = letter.senderBlock.replace(/\n+/g, " · ");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.senderHeader}>
          <Text>{letter.senderBlock}</Text>
        </View>

        <View style={styles.addressWindow}>
          <Text style={styles.returnLine}>{oneLineSender}</Text>
          <Text style={styles.recipient}>{letter.recipientBlock}</Text>
        </View>

        <View style={styles.dateRow}>
          <Text>{letter.dateLine}</Text>
        </View>

        <Text style={styles.subject}>{letter.subjectDe}</Text>

        {letter.paragraphs.map((p, idx) => (
          <Text key={idx} style={styles.paragraph}>
            {p.de}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
