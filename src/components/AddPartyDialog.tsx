import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Contact } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import type { PartyKind } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";

type ContactsNav = Navigator & {
  contacts?: { select: (p: string[], o?: { multiple?: boolean }) => Promise<{ name?: string[]; tel?: string[]; email?: string[] }[]> };
};

export function AddPartyDialog({
  open,
  onOpenChange,
  kind,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: PartyKind;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t } = useI18n();
  const canPick = typeof navigator !== "undefined" && "contacts" in navigator;

  const pick = async () => {
    try {
      const res = await (navigator as ContactsNav).contacts!.select(["name", "tel", "email"], { multiple: false });
      const c = res[0];
      if (c) {
        setName(c.name?.[0] ?? "");
        const rawTel = c.tel?.[0] ?? "";
        // Clean +91, country codes, and non-digit characters so user sees the clean 10-digit number
        setPhone(normalizePhone(rawTel));
        setEmail(c.email?.[0] ?? "");
      }
    } catch {
      toast.error("Couldn't open contacts");
    }
  };

  const save = async () => {
    if (!name.trim()) return void toast.error("Enter a name");
    setSaving(true);
    const cleanedPhone = normalizePhone(phone);
    const { data, error } = await supabase
      .from("parties")
      .insert({ name: name.trim(), phone: cleanedPhone || null, email: email.trim() || null, kind })
      .select()
      .single();
    setSaving(false);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["parties"] });
    setName("");
    setPhone("");
    setEmail("");
    onOpenChange(false);
    navigate({ to: "/party/$id", params: { id: data.id } });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-[92dvh] max-h-[92dvh] flex flex-col focus:outline-none">
        <div className="mx-auto flex h-full min-h-0 w-full max-w-md flex-1 flex-col overflow-hidden px-4">
          <DrawerHeader className="shrink-0 px-0 text-left">
            <DrawerTitle className="font-display text-2xl">
              {kind === "customer" ? t("add_customer") : t("add_supplier")}
            </DrawerTitle>
          </DrawerHeader>
          {canPick && (
            <Button type="button" variant="secondary" className="mb-4 h-12 w-full shrink-0" onClick={pick}>
              <Contact className="mr-2 h-5 w-5" /> Pick from phone contacts
            </Button>
          )}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pb-4">
            <div className="space-y-1.5">
              <Label htmlFor="pname">Name</Label>
              <Input id="pname" className="h-12" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh Kirana" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pphone">WhatsApp / Mobile number</Label>
              <Input
                id="pphone"
                className="h-12"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith("+") || val.startsWith("0") || val.includes(" ") || val.includes("-")) {
                    setPhone(normalizePhone(val));
                  } else {
                    setPhone(val);
                  }
                }}
                onBlur={() => setPhone(normalizePhone(phone))}
                placeholder="98765 43210"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pemail">Email (optional)</Label>
              <Input id="pemail" className="h-12" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" />
            </div>
            <p className="text-xs text-muted-foreground">If they use LenaDena with this mobile or email, they'll see this khata live.</p>
          </div>
          <div className="shrink-0 border-t bg-background/95 px-0 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <Button className="h-12 w-full text-base" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
