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
        bg: "bg-accent-soft border border-accent-line",
        title: "text-accent",
        content: "text-accent",
      };
    }
    return {
      bg: "bg-muted border border-border",
      title: "text-foreground",
      content: "text-foreground",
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
