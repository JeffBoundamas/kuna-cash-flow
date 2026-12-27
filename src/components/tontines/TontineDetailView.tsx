import { useState, useMemo, useCallback } from "react";
import { ArrowLeft, HandCoins, Gift, Pencil, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatXAF } from "@/lib/currency";
import { useTontineMembers, useTontinePayments, useDeleteTontine } from "@/hooks/use-tontines";
import { usePaymentMethodsWithBalance } from "@/hooks/use-payment-methods-with-balance";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import TontineTimeline from "./TontineTimeline";
import LogContributionSheet from "./LogContributionSheet";
import ReceivePotSheet from "./ReceivePotSheet";
import TontineCelebration from "./TontineCelebration";
import EditTontineSheet from "./EditTontineSheet";
import ManageMembersSheet from "./ManageMembersSheet";
import MemberInfoSheet from "./MemberInfoSheet";
import type { Tontine, TontineMember } from "@/lib/tontine-types";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface Props {
  tontine: Tontine;
  onBack: () => void;
}

const TontineDetailView = ({ tontine, onBack }: Props) => {
  const { data: members = [] } = useTontineMembers(tontine.id);
  const { data: payments = [] } = useTontinePayments(tontine.id);
  const { data: accounts = [] } = usePaymentMethodsWithBalance();

  const [showContribution, setShowContribution] = useState(false);
  const [showReceivePot, setShowReceivePot] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showManageMembers, setShowManageMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TontineMember | null>(null);

  const handleCelebrationDone = useCallback(() => setShowCelebration(false), []);

  const myMember = useMemo(() => members.find(m => m.is_current_user), [members]);
  const isMyTurn = myMember && myMember.position_in_order === tontine.current_cycle;
  const potAmount = tontine.contribution_amount * tontine.total_members;

  const myContributions = useMemo(
    () => payments.filter(p => p.type === "contribution"),
    [payments]
  );
  const totalContributed = useMemo(
    () => myContributions.reduce((s, p) => s + p.amount, 0),
    [myContributions]
  );
  const totalExpected = tontine.contribution_amount * tontine.total_members;
  const contributionPercent = totalExpected > 0 ? Math.min(100, Math.round((totalContributed / totalExpected) * 100)) : 0;

  const accMap = new Map(accounts.map(a => [a.id, a]));

  const myPayoutInfo = useMemo(() => {
    if (!myMember) return { label: "—", sub: "" };
    if (myMember.has_received_pot) return { label: "Déjà reçu ✓", sub: "" };
    if (myMember.payout_date) {
      return {
        label: new Date(myMember.payout_date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
        sub: `Position ${myMember.position_in_order}`,
      };
    }
    return { label: `Position ${myMember.position_in_order}`, sub: "" };
  }, [myMember]);

  const remainingCycles = tontine.total_members - myContributions.length;

  return (
    <div className="pb-28 space-y-5">
      {/* Header */}
      <div className="px-4 pt-4 flex items-center gap-2">
        <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold font-display truncate">{tontine.name}</h1>
          <p className="text-xs text-muted-foreground">
            {tontine.frequency === "monthly" ? "Mensuelle" : "Hebdomadaire"} · Cycle {tontine.current_cycle}/{tontine.total_members}
          </p>
        </div>
        <Badge className={cn(
          "text-[10px]",
          tontine.status === "active" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
        )}>
          {tontine.status === "active" ? "Active" : "Terminée"}
        </Badge>
        <button onClick={() => setShowEdit(true)} className="text-muted-foreground hover:text-foreground p-1.5">
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      {/* Pot amount hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-4"
      >
        <Card className="p-5 text-center bg-gold-muted">
          <p className="text-xs text-muted-foreground">Pot total</p>
          <p className="text-3xl font-bold font-display text-gold">{formatXAF(potAmount)}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {tontine.total_members} × {formatXAF(tontine.contribution_amount)}
          </p>
        </Card>
      </motion.div>

      {/* Timeline */}
      <div className="px-4">
        <h2 className="text-sm font-semibold font-display text-muted-foreground mb-2">Ordre de passage</h2>
        <div className={cn(isMyTurn && "pt-8")}>
          <TontineTimeline
            members={members}
            currentCycle={tontine.current_cycle}
            onMemberTap={(m) => setSelectedMember(m)}
          />
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full mt-2 gap-2 text-xs text-muted-foreground"
          onClick={() => setShowManageMembers(true)}
        >
          <Users className="h-3.5 w-3.5" />
          Gérer les membres
        </Button>
      </div>

      {/* Chiffres : un seul bloc, sans cadre par chiffre */}
      <dl className="mx-4 grid grid-cols-3 divide-x divide-border">
        <div className="pr-3">
          <dt className="text-xs text-muted-foreground">Versé</dt>
          <dd className="mt-0.5 font-display text-base font-bold">{formatXAF(totalContributed)}</dd>
        </div>
        <div className="px-3">
          <dt className="text-xs text-muted-foreground">Restant</dt>
          <dd className="mt-0.5 font-display text-base font-bold">{remainingCycles} tour{remainingCycles > 1 ? "s" : ""}</dd>
        </div>
        <div className="pl-3">
          <dt className="text-xs text-muted-foreground">Mon tour</dt>
          <dd className={cn("mt-0.5 font-display text-base font-bold", myMember?.has_received_pot && "text-primary")}>{myPayoutInfo.label}</dd>
          {myPayoutInfo.sub && <dd className="text-xs text-muted-foreground">{myPayoutInfo.sub}</dd>}
        </div>
      </dl>

      {/* Progress bar */}
      {contributionPercent > 0 && (
        <div className="px-4">
          <div className="flex justify-between text-[10px] text-muted-foreground mb-1.5">
            <span>Cotisations {contributionPercent}%</span>
            <span>{formatXAF(totalContributed)} / {formatXAF(totalExpected)}</span>
          </div>
          <Progress value={contributionPercent} className="h-2" />
        </div>
      )}

      {/* Action buttons */}
      {tontine.status === "active" && (
        <div className="px-4 grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12 text-sm" onClick={() => setShowContribution(true)}>
            <HandCoins className="h-4 w-4 mr-2" />
            Cotiser
          </Button>
          <Button
            className="h-12 text-sm bg-gold hover:bg-gold/90 text-gold-foreground"
            onClick={() => setShowReceivePot(true)}
            disabled={!isMyTurn || myMember?.has_received_pot}
          >
            <Gift className="h-4 w-4 mr-2" />
            {isMyTurn ? "Pot reçu !" : "Pas mon tour"}
          </Button>
        </div>
      )}

      {/* Payment history */}
      <div className="px-4">
        <h2 className="text-sm font-semibold font-display text-muted-foreground mb-3">Historique des paiements</h2>
        {payments.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Aucun paiement enregistré</p>
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((p) => {
              const out = p.type === "contribution";
              const Icon = out ? HandCoins : Gift;
              const account = accMap.get(p.payment_method_id || p.linked_account_id || "");
              return (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <Icon className={cn("h-5 w-5 shrink-0", out ? "text-destructive" : "text-primary")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{out ? `Cotisation, tour ${p.cycle_number}` : "Pot reçu"}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(p.payment_date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                      {account && `, ${account.name}`}
                    </p>
                  </div>
                  <p className={cn("shrink-0 text-sm font-semibold", out ? "text-destructive" : "text-primary")}>
                    {out ? "-" : "+"}{formatXAF(p.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sheets */}
      <LogContributionSheet
        open={showContribution}
        onOpenChange={setShowContribution}
        tontineId={tontine.id}
        tontineName={tontine.name}
        amount={tontine.contribution_amount}
        currentCycle={tontine.current_cycle}
        totalMembers={tontine.total_members}
      />

      {myMember && (
        <ReceivePotSheet
          open={showReceivePot}
          onOpenChange={setShowReceivePot}
          tontineId={tontine.id}
          tontineName={tontine.name}
          potAmount={potAmount}
          currentCycle={tontine.current_cycle}
          memberId={myMember.id}
          onPotReceived={() => setShowCelebration(true)}
        />
      )}

      <TontineCelebration
        show={showCelebration}
        onDone={handleCelebrationDone}
        potAmount={formatXAF(potAmount)}
      />

      <EditTontineSheet
        open={showEdit}
        onOpenChange={setShowEdit}
        tontine={tontine}
        onDeleted={onBack}
      />

      <ManageMembersSheet
        open={showManageMembers}
        onOpenChange={setShowManageMembers}
        tontine={tontine}
      />

      <MemberInfoSheet
        open={!!selectedMember}
        onOpenChange={(open) => !open && setSelectedMember(null)}
        member={selectedMember}
        onAddPhone={() => {
          setSelectedMember(null);
          setShowManageMembers(true);
        }}
      />
    </div>
  );
};

export default TontineDetailView;
