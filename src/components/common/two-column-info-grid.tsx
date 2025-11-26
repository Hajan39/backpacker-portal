import type { ReactNode } from "react";

export type InfoBox = {
  title: string;
  content: string | ReactNode;
  variant?: "amber" | "slate";
};

export type TwoColumnInfoGridProps = {
  boxes: [InfoBox, InfoBox]; // Exactly 2 boxes
};

export const TwoColumnInfoGrid: React.FC<TwoColumnInfoGridProps> = ({
  boxes,
}) => {
  const getVariantClasses = (variant: "amber" | "slate" = "amber") => {
    if (variant === "amber") {
      return {
        bg: "bg-amber-50 border border-amber-200",
        title: "text-amber-900",
        content: "text-amber-700",
      };
    }
    return {
      bg: "bg-slate-50 border border-slate-200",
      title: "text-slate-900",
      content: "text-slate-700",
    };
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {boxes.map((box) => {
        const classes = getVariantClasses(box.variant);
        return (
          <div className={`rounded-lg p-4 ${classes.bg}`} key={box.title}>
            <h4 className={`mb-2 font-semibold ${classes.title}`}>
              {box.title}
            </h4>
            {typeof box.content === "string" ? (
              <p className={`text-sm ${classes.content}`}>{box.content}</p>
            ) : (
              <div className={`text-sm ${classes.content}`}>{box.content}</div>
            )}
          </div>
        );
      })}
    </div>
  );
};
