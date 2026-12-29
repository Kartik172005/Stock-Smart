import { useCallback, useMemo, useState } from 'react';
import { ArrowLeftRight, Download, Search } from 'lucide-react';
import { useAsync, useDebounce, useDocumentTitle } from '../hooks';
import { tradingApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Field, { Input, Select } from '../components/ui/Field';
import Tabs from '../components/ui/Tabs';
import TransactionList from '../components/transactions/TransactionList';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/States';
import { formatINR, formatPercent } from '../utils/format';
import { useNavigate } from 'react-router-dom';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amountHigh', label: 'Amount: high → low' },
  { value: 'amountLow', label: 'Amount: low → high' },
];

export default function Transactions() {
  useDocumentTitle('Transactions');
  const navigate = useNavigate();

  const [type, setType] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const debounced = useDebounce(query, 250);

  const load = useCallback(() => tradingApi.history({ limit: 500 }), []);
  const { data, loading, error, reload } = useAsync(load, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const term = debounced.trim().toUpperCase();
    return data.transactions.filter((tx) => {
      const matchesType = type === 'ALL' || tx.type === type;
      const matchesTerm =
        !term ||
        tx.symbol.includes(term) ||
        (tx.name || '').toUpperCase().includes(term);
      return matchesType && matchesTerm;
    });
  }, [data, type, debounced]);

  function exportCsv() {
    if (!rows.length) return;
    const header = ['Symbol', 'Name', 'Type', 'Quantity', 'Price', 'Total', 'Realised PnL', 'Date'];
    const body = rows.map((tx) =>
      [
        tx.symbol,
        `"${(tx.name || '').replace(/"/g, '""')}"`,
        tx.type,
        tx.quantity,
        tx.price,
        tx.totalAmount,
        tx.realizedPnl || 0,
        new Date(tx.executedAt).toISOString(),
      ].join(',')
    );
    const csv = [header.join(','), ...body].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `stocksmart-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (loading && !data) return <CardSkeleton count={3} />;
  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load transactions" />;
  }

  const stats = data.stats;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={String(stats.BUY.count + stats.SELL.count)}
          sub={`${stats.BUY.count} buys · ${stats.SELL.count} sells`}
          icon={ArrowLeftRight}
        />
        <StatCard
          label="Total bought"
          value={formatINR(stats.BUY.amount)}
          sub="capital deployed"
          icon={ArrowLeftRight}
          tone="up"
        />
        <StatCard
          label="Total sold"
          value={formatINR(stats.SELL.amount)}
          sub="capital released"
          icon={ArrowLeftRight}
          tone="down"
        />
        <StatCard
          label="Realised P/L"
          value={formatINR(stats.SELL.realizedPnl || 0)}
          delta={stats.SELL.count > 0 ? formatPercent(
            stats.BUY.amount > 0
              ? ((stats.SELL.realizedPnl || 0) / stats.BUY.amount) * 100
              : 0
          ) : undefined}
          deltaLabel="on closed trades"
          icon={ArrowLeftRight}
          tone={(stats.SELL.realizedPnl || 0) >= 0 ? 'up' : 'down'}
        />
      </div>

      <Panel>
        <SectionHeader
          title="Transaction history"
          subtitle="Every virtual order you have placed"
          action={
            <Button variant="secondary" size="sm" onClick={exportCsv} disabled={rows.length === 0}>
              <Download size={14} /> Export CSV
            </Button>
          }
        />

        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="lg:w-64">
            <Field label="Order type">
              <Tabs
                value={type}
                onChange={setType}
                options={[
                  { value: 'ALL', label: 'All' },
                  { value: 'BUY', label: 'Buys' },
                  { value: 'SELL', label: 'Sells' },
                ]}
              />
            </Field>
          </div>

          <Field label="Search symbol" className="flex-1">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. RELIANCE"
                className="pl-9"
              />
            </div>
          </Field>

          <Field label="Sort by" className="lg:w-52">
            <Select value={sort} onChange={(event) => setSort(event.target.value)}>
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <p className="mb-3 text-xs text-muted">
          Showing <span className="font-semibold text-ink">{rows.length}</span> of{' '}
          {data.transactions.length} transactions
        </p>

        {rows.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title={data.transactions.length === 0 ? 'No transactions yet' : 'No matches'}
            description={
              data.transactions.length === 0
                ? 'Place your first virtual order from the market page and it will appear here.'
                : 'Try a different search term or order type.'
            }
            action={
              data.transactions.length === 0 ? (
                <Button size="sm" onClick={() => navigate('/market')}>
                  Open the market
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQuery('');
                    setType('ALL');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <TransactionList
            transactions={[...rows].sort((a, b) => {
              if (sort === 'oldest') return new Date(a.executedAt) - new Date(b.executedAt);
              if (sort === 'amountHigh') return b.totalAmount - a.totalAmount;
              if (sort === 'amountLow') return a.totalAmount - b.totalAmount;
              return new Date(b.executedAt) - new Date(a.executedAt);
            })}
          />
        )}
      </Panel>
    </div>
  );
}
