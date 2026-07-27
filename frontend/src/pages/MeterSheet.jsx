import { useEffect, useState } from 'react';
import { BillAPI } from '../api/api';

const currentMonth = () => new Date().toISOString().slice(0, 7);

export default function MeterSheet() {
  const [month, setMonth] = useState(currentMonth());
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    load();
  }, [month]);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await BillAPI.getMeterSheet(month);
      setSheet(res.data.data);
    } catch (err) {
      setErrorMsg('Could not load the meter sheet.');
    } finally {
      setLoading(false);
    }
  };

  // Calculate building grand totals
  const overallTotals = sheet
    ? Object.values(sheet.floors).flat().reduce(
        (acc, row) => {
          acc.totalRent += Number(row.rent || 0);
          if (row.electricity_amount !== null) {
            acc.totalElectricity += Number(row.electricity_amount || 0);
          }
          if (row.total_amount !== null) {
            acc.totalCombined += Number(row.total_amount || 0);
          } else {
            acc.totalCombined += Number(row.rent || 0);
          }
          return acc;
        },
        { totalRent: 0, totalElectricity: 0, totalCombined: 0 }
      )
    : null;

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 no-print">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">Monthly Round</div>
          <h1 className="font-display text-3xl md:text-4xl text-ink">Meter Reading Sheet</h1>
          <p className="text-slate mt-2 max-w-xl text-sm">
            Dynamically generated for all rooms currently in the system ({sheet?.total_rooms || 0} rooms). Includes Room Rent, Meter Readings, and Total Amounts.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <label className="block">
            <span className="text-xs font-medium uppercase tracking-wide text-slate">Month</span>
            <input
              type="month"
              className="input mt-1"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </label>
          <button onClick={() => window.print()} className="btn-accent">Print / Save as PDF</button>
        </div>
      </div>

      {loading && <div className="text-slate no-print">Loading sheet…</div>}
      {errorMsg && <div className="bg-rust-light text-rust rounded-md px-4 py-3 text-sm mb-6 no-print">{errorMsg}</div>}

      {!loading && !errorMsg && sheet && (
        <div className="print-sheet bg-white rounded-lg border border-ink/10 p-6 shadow-sm">
          <div className="hidden print:block mb-6">
            <h2 className="font-display text-2xl text-ink">Raj Homes — Monthly Meter Reading Sheet</h2>
            <p className="text-sm text-slate">Month: {sheet.month} · Total Rooms: {sheet.total_rooms}</p>
          </div>

          {Object.entries(sheet.floors).map(([floor, rows]) => {
            const floorTotals = rows.reduce(
              (acc, row) => {
                acc.rent += Number(row.rent || 0);
                if (row.electricity_amount !== null) acc.elec += Number(row.electricity_amount || 0);
                if (row.total_amount !== null) acc.total += Number(row.total_amount || 0);
                else acc.total += Number(row.rent || 0);
                return acc;
              },
              { rent: 0, elec: 0, total: 0 }
            );

            return (
              <div key={floor} className="mb-8 last:mb-0">
                <div className="flex items-center justify-between border-b-2 border-ink/20 pb-2 mb-3">
                  <h3 className="font-display text-lg text-ink">{floor}</h3>
                  <span className="text-xs font-mono text-slate">{rows.length} rooms</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-ink/20 text-left bg-paper/50">
                        <th className="py-2 px-2 font-semibold">Room</th>
                        <th className="py-2 px-2 font-semibold">Resident(s)</th>
                        <th className="py-2 px-2 font-semibold text-right">Room Rent</th>
                        <th className="py-2 px-2 font-semibold text-right">Prev. Reading</th>
                        <th className="py-2 px-2 font-semibold text-right">Curr. Reading</th>
                        <th className="py-2 px-2 font-semibold text-right">Units</th>
                        <th className="py-2 px-2 font-semibold text-right">Rate</th>
                        <th className="py-2 px-2 font-semibold text-right">Elec. Amt</th>
                        <th className="py-2 px-2 font-semibold text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.room_id} className="border-b border-ink/10 hover:bg-paper/30">
                          <td className="py-2 px-2 font-mono font-medium">{row.room_number}</td>
                          <td className="py-2 px-2 max-w-[180px] truncate">
                            {row.tenant_name || <span className="text-slate italic">Vacant</span>}
                            {row.already_billed_for_target_month && (
                              <span className="ml-1.5 text-[9px] uppercase font-mono bg-moss-light text-moss px-1 py-0.5 rounded">
                                Billed
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono">₹{row.rent}</td>
                          <td className="py-2 px-2 text-right font-mono">
                            {row.previous_reading !== null ? row.previous_reading : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono">
                            {row.current_reading !== null ? (
                              row.current_reading
                            ) : (
                              <span className="inline-block w-16 border-b border-ink/30">&nbsp;</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono">
                            {row.units_consumed !== null ? row.units_consumed : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono">₹{row.rate_per_unit}</td>
                          <td className="py-2 px-2 text-right font-mono">
                            {row.electricity_amount !== null ? `₹${row.electricity_amount}` : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-semibold text-ink">
                            {row.total_amount !== null ? `₹${row.total_amount}` : `₹${row.rent}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-paper font-medium border-t border-ink/20">
                        <td colSpan={2} className="py-2 px-2 font-semibold">Subtotal ({floor})</td>
                        <td className="py-2 px-2 text-right font-mono font-semibold">₹{floorTotals.rent}</td>
                        <td colSpan={4}></td>
                        <td className="py-2 px-2 text-right font-mono font-semibold">₹{floorTotals.elec}</td>
                        <td className="py-2 px-2 text-right font-mono font-bold text-brass">₹{floorTotals.total}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })}

          {overallTotals && (
            <div className="mt-8 pt-4 border-t-2 border-ink text-sm bg-paper/80 p-4 rounded-md">
              <h4 className="font-display text-base text-ink mb-2">Building Grand Totals ({sheet.total_rooms} Rooms)</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                <div>
                  <span className="text-slate block">Total Room Rent:</span>
                  <span className="text-base font-semibold text-ink">₹{overallTotals.totalRent}</span>
                </div>
                <div>
                  <span className="text-slate block">Billed Electricity:</span>
                  <span className="text-base font-semibold text-ink">₹{overallTotals.totalElectricity}</span>
                </div>
                <div className="col-span-2 sm:col-span-2 text-right">
                  <span className="text-slate block">Grand Total Amount:</span>
                  <span className="text-lg font-bold text-brass">₹{overallTotals.totalCombined}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
