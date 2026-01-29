import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Edit2, Trash2, MoreVertical, Users, User } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const categoryColors = {
  housing: 'bg-blue-100 text-blue-700',
  groceries: 'bg-green-100 text-green-700',
  utilities: 'bg-amber-100 text-amber-700',
  transportation: 'bg-purple-100 text-purple-700',
  education: 'bg-indigo-100 text-indigo-700',
  medical: 'bg-rose-100 text-rose-700',
  repairs: 'bg-orange-100 text-orange-700',
  household: 'bg-teal-100 text-teal-700',
  entertainment: 'bg-pink-100 text-pink-700',
  shopping: 'bg-cyan-100 text-cyan-700',
  custom: 'bg-slate-100 text-slate-700'
};

const categoryLabels = {
  housing: 'Housing',
  groceries: 'Groceries',
  utilities: 'Utilities',
  transportation: 'Transport',
  education: 'Education',
  medical: 'Medical',
  repairs: 'Repairs',
  household: 'Household',
  entertainment: 'Entertainment',
  shopping: 'Shopping',
  custom: 'Custom'
};

export default function ExpenseList({ expenses, onEdit, onDelete }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="text-left py-4 px-6 text-sm font-medium text-slate-500">Title</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-slate-500">Category</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-slate-500">Date</th>
              <th className="text-right py-4 px-6 text-sm font-medium text-slate-500">Amount</th>
              <th className="text-right py-4 px-6 text-sm font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {expenses.map((expense, index) => (
                <motion.tr
                  key={expense.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-b border-slate-50 hover:bg-slate-50 transition-colors"
                >
                  <td className="py-4 px-6">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-700">{expense.title}</p>
                        {expense.is_shared && (
                          <Users className="w-3 h-3 text-blue-500" title="Shared expense" />
                        )}
                        {expense.assigned_to && !expense.is_shared && (
                          <User className="w-3 h-3 text-purple-500" title={`Assigned to ${expense.assigned_to}`} />
                        )}
                      </div>
                      {expense.subcategory && (
                        <p className="text-xs text-slate-400">{expense.subcategory}</p>
                      )}
                      {expense.assigned_to && (
                        <p className="text-xs text-purple-600">→ {expense.assigned_to.split('@')[0]}</p>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <Badge className={categoryColors[expense.category]}>
                      {categoryLabels[expense.category]}
                    </Badge>
                  </td>
                  <td className="py-4 px-6 text-slate-600">
                    {format(new Date(expense.date), 'MMM d, yyyy')}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span className="font-semibold text-slate-800">
                      ₹{expense.amount?.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(expense)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => onDelete(expense.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
      {expenses.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          No expenses recorded yet
        </div>
      )}
    </div>
  );
}