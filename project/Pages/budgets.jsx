import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { startOfMonth, endOfMonth } from 'date-fns';
import { Plus, Edit2, Trash2, Wallet, AlertTriangle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const categories = [
  { value: 'housing', label: 'Housing', icon: '🏠' },
  { value: 'groceries', label: 'Groceries & Food', icon: '🛒' },
  { value: 'utilities', label: 'Utilities', icon: '⚡' },
  { value: 'transportation', label: 'Transportation', icon: '🚗' },
  { value: 'education', label: 'Education', icon: '📚' },
  { value: 'medical', label: 'Medical', icon: '🏥' },
  { value: 'repairs', label: 'Repairs', icon: '🔧' },
  { value: 'household', label: 'Household', icon: '🏡' },
  { value: 'entertainment', label: 'Entertainment', icon: '🎬' },
  { value: 'shopping', label: 'Shopping', icon: '🛍️' },
  { value: 'custom', label: 'Custom', icon: '📋' },
];

export default function Budgets() {
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [formData, setFormData] = useState({
    category: '',
    monthly_limit: '',
    alert_threshold: 80,
    is_active: true
  });

  const queryClient = useQueryClient();

  const { data: budgets = [], isLoading: loadingBudgets } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list(),
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => base44.entities.Expense.list('-date', 500),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Budget.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      resetForm();
      toast.success('Budget created');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Budget.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      resetForm();
      toast.success('Budget updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Budget.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Budget deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingBudget(null);
    setFormData({
      category: '',
      monthly_limit: '',
      alert_threshold: 80,
      is_active: true
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      monthly_limit: parseFloat(formData.monthly_limit),
      alert_threshold: parseInt(formData.alert_threshold)
    };
    if (editingBudget) {
      updateMutation.mutate({ id: editingBudget.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category,
      monthly_limit: budget.monthly_limit?.toString() || '',
      alert_threshold: budget.alert_threshold || 80,
      is_active: budget.is_active !== false
    });
    setShowForm(true);
  };

  // Calculate current month spending
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const currentMonthExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate >= monthStart && expDate <= monthEnd;
  });

  const getCategorySpending = (category) => {
    return currentMonthExpenses
      .filter(exp => exp.category === category)
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);
  };

  const getCategoryInfo = (category) => categories.find(c => c.value === category) || { label: category, icon: '📋' };

  const totalBudget = budgets.reduce((sum, b) => sum + (b.monthly_limit || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + getCategorySpending(b.category), 0);

  const existingCategories = budgets.map(b => b.category);
  const availableCategories = categories.filter(c => !existingCategories.includes(c.value) || editingBudget?.category === c.value);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Budget Management" 
          subtitle={`₹${totalSpent.toLocaleString()} spent of ₹${totalBudget.toLocaleString()} budget`}
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
            disabled={availableCategories.length === 0}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Budget
          </Button>
        </PageHeader>

        {/* Overview Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Monthly Overview</p>
                <p className="text-3xl font-bold text-slate-800">
                  ₹{totalSpent.toLocaleString()} <span className="text-lg font-normal text-slate-400">/ ₹{totalBudget.toLocaleString()}</span>
                </p>
              </div>
              <div className="flex-1 max-w-md">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500">Overall Progress</span>
                  <span className={totalBudget > 0 && (totalSpent / totalBudget) > 0.8 ? 'text-amber-600 font-medium' : 'text-slate-600'}>
                    {totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(0) : 0}%
                  </span>
                </div>
                <Progress 
                  value={totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0} 
                  className="h-3"
                />
                <p className="text-xs text-slate-400 mt-1">
                  ₹{(totalBudget - totalSpent).toLocaleString()} remaining
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              onClick={resetForm}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-6">
                  {editingBudget ? 'Edit Budget' : 'Set Category Budget'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(v) => setFormData({ ...formData, category: v })}
                      disabled={!!editingBudget}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableCategories.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.icon} {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Monthly Limit (₹)</Label>
                    <Input
                      type="number"
                      value={formData.monthly_limit}
                      onChange={(e) => setFormData({ ...formData, monthly_limit: e.target.value })}
                      placeholder="e.g., 10000"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Alert Threshold (%)</Label>
                    <Select
                      value={formData.alert_threshold?.toString()}
                      onValueChange={(v) => setFormData({ ...formData, alert_threshold: parseInt(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[50, 60, 70, 80, 90, 95].map(t => (
                          <SelectItem key={t} value={t.toString()}>Alert at {t}%</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <Label>Active</Label>
                    <Switch
                      checked={formData.is_active}
                      onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingBudget ? 'Update' : 'Create'} Budget
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Budget Cards */}
        {budgets.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No budgets set"
            description="Set monthly budgets for different categories to track your spending"
            actionLabel="Set Budget"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgets.map((budget, index) => {
              const categoryInfo = getCategoryInfo(budget.category);
              const spent = getCategorySpending(budget.category);
              const percentage = budget.monthly_limit > 0 ? (spent / budget.monthly_limit) * 100 : 0;
              const remaining = budget.monthly_limit - spent;
              const isOverThreshold = percentage >= (budget.alert_threshold || 80);
              const isOverBudget = percentage >= 100;

              return (
                <motion.div
                  key={budget.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={`hover:shadow-md transition-shadow ${!budget.is_active ? 'opacity-50' : ''} ${isOverBudget ? 'border-red-200 bg-red-50' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{categoryInfo.icon}</span>
                          <CardTitle className="text-base">{categoryInfo.label}</CardTitle>
                        </div>
                        {isOverThreshold && !isOverBudget && (
                          <Badge className="bg-amber-100 text-amber-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            {percentage.toFixed(0)}%
                          </Badge>
                        )}
                        {isOverBudget && (
                          <Badge className="bg-red-100 text-red-700">
                            Over Budget
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-slate-500">₹{spent.toLocaleString()} spent</span>
                          <span className="font-medium text-slate-700">₹{budget.monthly_limit?.toLocaleString()}</span>
                        </div>
                        <Progress 
                          value={Math.min(percentage, 100)} 
                          className={`h-2 ${isOverBudget ? '[&>div]:bg-red-500' : isOverThreshold ? '[&>div]:bg-amber-500' : ''}`}
                        />
                        <p className={`text-xs mt-1 ${remaining < 0 ? 'text-red-500' : 'text-slate-400'}`}>
                          {remaining >= 0 ? `₹${remaining.toLocaleString()} remaining` : `₹${Math.abs(remaining).toLocaleString()} over budget`}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(budget)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(budget.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        <span className="text-xs text-slate-400">
                          Alert at {budget.alert_threshold || 80}%
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}