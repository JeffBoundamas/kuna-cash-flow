import { ChevronRight, Lightbulb } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Insight } from "@/lib/insights";

const InsightCard = ({ insight }: { insight: Insight }) => {
  const navigate = useNavigate();
  const body = (
    <>
      <Lightbulb className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" strokeWidth={1.9} />
      <span className="flex-1 text-left">
        <span className="block text-[15px] leading-snug">{insight.text}</span>
        {insight.action && (
          <span className="mt-1 inline-flex items-center gap-0.5 text-sm font-semibold text-primary">
            {insight.action}
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </span>
    </>
  );
  const style = "flex w-full items-start gap-3 rounded-3xl bg-secondary p-5 animate-fade-in";
  return insight.to ? (
    <button className={style} onClick={() => navigate(insight.to!)}>{body}</button>
  ) : (
    <div className={style}>{body}</div>
  );
};

export default InsightCard;
