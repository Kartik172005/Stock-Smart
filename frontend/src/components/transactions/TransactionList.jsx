import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Badge, PnlText } from '../ui/Badge';
import { EmptyState } from '../ui/States';
import { cn, formatDateTime, formatINR, formatShares } from '../../utils/format';

/**
 * Transaction history table. Shared by the dashboard (recent activity) and
 * the full Transactions page.
 *
 * @param {{transactions: Array, compact?: boolean, showPnl?: boolean}} props
 */
export default function TransactionList({
  transactions = [],
  compact = false,
  emptyTitle = 'No transactions yet',
  emptyDescription = 'Your buy and sell orders will appear here once you start trading.',
}) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={ArrowUpRight}
        title={emptyTitle}
        description={emptyDescription}
        className="border border-dashed"
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left">
            <th className="py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-muted">
              Stock
            </th>
            <th className="py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-muted">
              Type
            </th>
            <th className="py-2.5 pr-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted">
              Qty
            </th>
            <th className="py-2.5 pr-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted">
              Price
            </th>
            <th className="py-2.5 pr-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted">
              Total
            </th>
            {!compact && (
              <th className="py-2.5 pr-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted">
                P/L
              </th>
            )}
            <th className="py-2.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted">
              Date
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-line">
          {transactions.map((tx) => {
            const isBuy = tx.type === 'BUY';
            return (
              <tr key={tx._id} className="transition-colors hover:bg-brand/5">
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                        isBuy ? 'bg-up-soft text-up' : 'bg-down-soft text-down'
                      )}
                    >
                      {isBuy ? (
                        <ArrowUpRight size={15} aria-hidden="true" />
                      ) : (
                        <ArrowDownLeft size={15} aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{tx.symbol}</span>
                      <span className="block truncate text-xs text-muted">{tx.name}</span>
                    </span>
                  </div>
                </td>

                <td className="py-3 pr-3">
                  <Badge tone={isBuy ? 'up' : 'down'}>{tx.type}</Badge>
                </td>

                <td className="py-3 pr-3 text-right text-ink tabular">{formatShares(tx.quantity)}</td>
                <td className="py-3 pr-3 text-right text-ink tabular">{formatINR(tx.price)}</td>
                <td className="py-3 pr-3 text-right font-semibold text-ink tabular">
                  {formatINR(tx.totalAmount)}
                </td>

                {!compact && (
                  <td className="py-3 pr-3 text-right">
                    {tx.type === 'SELL' ? (
                      <PnlText value={tx.realizedPnl} />
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                )}

                <td className="py-3 text-right text-xs text-muted whitespace-nowrap">
                  {formatDateTime(tx.executedAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
