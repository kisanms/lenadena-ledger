import { describe, expect, it } from "vitest";
import { receiptMessage, type Party } from "./ledger";

const party = (kind: Party["kind"]): Party => ({
  id: "party-1",
  kind,
  name: "Ramesh",
  phone: null,
  note: null,
  balance: 0,
  last_activity: "2026-01-01T00:00:00.000Z",
});

describe("receiptMessage", () => {
  it("creates a short credit receipt and shows the remaining due balance", () => {
    expect(receiptMessage({
      business: "Ramdev General Store",
      party: party("customer"),
      entry: { direction: "gave", amount: 4874, entry_date: "2026-01-01T00:00:00.000Z" },
      balance: 5453,
    })).toBe([
      "LenaDena: ₹4874 credit added by Ramdev General Store.",
      "Balance now: ₹5453 Due",
      "https://lenadena-one-stop-solution.vercel.app/apk",
    ].join("\n"));
  });

  it("creates a short payment receipt and marks a zero balance settled", () => {
    expect(receiptMessage({
      business: "Ramdev General Store",
      party: party("customer"),
      entry: { direction: "got", amount: 3000, entry_date: "2026-01-01T00:00:00.000Z" },
      balance: 0,
    })).toBe([
      "LenaDena: ₹3000 payment added by Ramdev General Store.",
      "Balance now: ₹0 Settled",
      "https://lenadena-one-stop-solution.vercel.app/apk",
    ].join("\n"));
  });

  it("uses payable wording when the shop owes the counterparty", () => {
    expect(receiptMessage({
      business: "Ramdev General Store",
      party: party("supplier"),
      entry: { direction: "got", amount: 1250, entry_date: "2026-01-01T00:00:00.000Z" },
      balance: -1250,
    })).toContain("Balance now: ₹1250 Payable");
  });
});