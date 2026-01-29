import { motion } from 'framer-motion';
import { Plus, Receipt, CreditCard, PiggyBank, Plane } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from "@/utils";

const actions = [
  { icon: Plus, label: 'Add Expense', page: 'Expenses', color: 'bg-emerald-500' },
  { icon: Receipt, label: 'View Bills', page: 'Bills', color: 'bg-amber-500' },
  { icon: CreditCard, label: 'Insurance', page: 'Insurance', color: 'bg-blue-500' },
  { icon: PiggyBank, label: 'Investments', page: 'Investments', color: 'bg-violet-500' },
  { icon: Plane, label: 'Travel Plan', page: 'Travel', color: 'bg-rose-500' },
];

export default function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100"
    >
      <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h3>
      <div className="grid grid-cols-5 gap-3">
        {actions.map((action, index) => (
          <Link
            key={action.label}
            to={createPageUrl(action.page)}
            className="group"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className={`p-3 rounded-xl ${action.color} shadow-lg group-hover:shadow-xl transition-shadow`}>
                <action.icon className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-slate-600 text-center">{action.label}</span>
            </motion.div>
          </Link>
        ))}
      </div>
    </motion.div>
  );
}