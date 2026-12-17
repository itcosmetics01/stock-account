import type { IMoneyText } from "@/lib/types";

interface IMoneyProps {
  money: IMoneyText;
  /** Classes for the main amount, e.g. "font-semibold". */
  className?: string;
}

/**
 * An amount in a line of text, with the other currency after it, quieter: ৳1,500 (€10.56).
 * Cards and figures put the other currency on a line of its own instead.
 */
export default function Money({ money, className }: IMoneyProps) {
  return (
    <>
      <span className={className}>{money.main}</span>
      {money.other ? (
        <span className="font-normal text-muted-foreground"> ({money.other})</span>
      ) : null}
    </>
  );
}
