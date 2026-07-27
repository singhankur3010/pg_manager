export default function BillHistoryTable({ bills }) {
  if (!bills || bills.length === 0) {
    return (
      <div className="text-sm text-slate italic border border-dashed border-ink/15 rounded-md px-4 py-6 text-center">
        No electricity readings recorded yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-ink/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-ink text-paper text-left">
            <th className="px-3 py-2 font-medium">Month</th>
            <th className="px-3 py-2 font-medium">Resident</th>
            <th className="px-3 py-2 font-medium text-right">Previous</th>
            <th className="px-3 py-2 font-medium text-right">Current</th>
            <th className="px-3 py-2 font-medium text-right">Units</th>
            <th className="px-3 py-2 font-medium text-right">Rate</th>
            <th className="px-3 py-2 font-medium text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill, i) => (
            <tr key={bill.id} className={i % 2 === 0 ? 'bg-white' : 'bg-paper'}>
              <td className="px-3 py-2 font-mono">{bill.month_year}</td>
              <td className="px-3 py-2">{bill.tenant?.name || '—'}</td>
              <td className="px-3 py-2 text-right font-mono">{bill.previous_reading}</td>
              <td className="px-3 py-2 text-right font-mono">{bill.current_reading}</td>
              <td className="px-3 py-2 text-right font-mono">{bill.units_consumed}</td>
              <td className="px-3 py-2 text-right font-mono">₹{bill.rate_per_unit}</td>
              <td className="px-3 py-2 text-right font-mono font-semibold">₹{bill.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
