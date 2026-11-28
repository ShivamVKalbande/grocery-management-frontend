/** "You save ₹12.00 on MRP" under a total. Nothing when there's no saving (e.g. all loose goods). */
export function MrpSavings({ amount, past = false }: { amount?: string | null; past?: boolean }) {
  if (!amount || !(Number(amount) > 0)) return null;
  return (
    <div className="flex justify-between text-sm font-medium text-leaf-deep">
      <span>{past ? 'You saved' : 'You save'} on MRP</span>
      <span className="num">₹{amount}</span>
    </div>
  );
}
