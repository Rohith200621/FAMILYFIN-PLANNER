import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, setDate, differenceInDays } from 'date-fns';
import { Plus, ExternalLink, Bell, Edit2, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const categoryOptions = [
  { value: 'electricity', label: 'Electricity', icon: '⚡' },
  { value: 'water', label: 'Water', icon: '💧' },
  { value: 'gas', label: 'Gas', icon: '🔥' },
  { value: 'internet', label: 'Internet', icon: '🌐' },
  { value: 'mobile', label: 'Mobile', icon: '📱' },
  { value: 'insurance', label: 'Insurance', icon: '🛡️' },
  { value: 'emi', label: 'EMI', icon: '🏦' },
  { value: 'subscription', label: 'Subscription', icon: '📺' },
  { value: 'other', label: 'Other', icon: '📋' },
];

export default function Bills() {
  const [showForm, setShowForm] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'electricity',
    amount: '',
    due_date: 1,
    payment_url: '',
    is_autopay: false,
    provider: '',
    account_number: ''
  });

  const queryClient = useQueryClient();

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['bills'],
    queryFn: () => base44.entities.Bill.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Bill.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bills'] });
      resetForm();
      toast.success('Bill added successfully');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Bill.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bills'] });
      resetForm();
      toast.success('Bill updated successfully');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Bill.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bills'] });
      toast.success('Bill deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingBill(null);
    setFormData({
      name: '',
      category: 'electricity',
      amount: '',
      due_date: 1,
      payment_url: '',
      is_autopay: false,
      provider: '',
      account_number: ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      amount: parseFloat(formData.amount),
      due_date: parseInt(formData.due_date)
    };
    if (editingBill) {
      updateMutation.mutate({ id: editingBill.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (bill) => {
    setEditingBill(bill);
    setFormData({
      name: bill.name,
      category: bill.category,
      amount: bill.amount?.toString() || '',
      due_date: bill.due_date,
      payment_url: bill.payment_url || '',
      is_autopay: bill.is_autopay || false,
      provider: bill.provider || '',
      account_number: bill.account_number || ''
    });
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (confirm('Delete this bill?')) {
      deleteMutation.mutate(id);
    }
  };

  const getNextDueDate = (dueDay) => {
    const today = new Date();
    const thisMonth = setDate(today, dueDay);
    if (thisMonth >= today) return thisMonth;
    return setDate(new Date(today.getFullYear(), today.getMonth() + 1, 1), dueDay);
  };

  const getBillStatus = (bill) => {
    const daysUntil = differenceInDays(getNextDueDate(bill.due_date), new Date());
    if (bill.is_autopay) return { label: 'Auto-pay', color: 'bg-blue-100 text-blue-700' };
    if (daysUntil <= 0) return { label: 'Due today', color: 'bg-red-100 text-red-700' };
    if (daysUntil <= 3) return { label: `${daysUntil}d left`, color: 'bg-amber-100 text-amber-700' };
    return { label: `Due ${format(getNextDueDate(bill.due_date), 'MMM d')}`, color: 'bg-slate-100 text-slate-600' };
  };

  const getCategoryIcon = (category) => {
    return categoryOptions.find(c => c.value === category)?.icon || '📋';
  };

  const totalMonthly = bills.reduce((sum, b) => sum + (b.amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Bills & Payments" 
          subtitle={`${bills.length} bills • ₹${totalMonthly.toLocaleString()}/month`}
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Bill
          </Button>
        </PageHeader>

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
                  {editingBill ? 'Edit Bill' : 'Add New Bill'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Bill Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Electricity Bill"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(v) => setFormData({ ...formData, category: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.icon} {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Amount (₹)</Label>
                      <Input
                        type="number"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Due Date (Day)</Label>
                      <Select
                        value={formData.due_date?.toString()}
                        onValueChange={(v) => setFormData({ ...formData, due_date: parseInt(v) })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 31 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {i + 1}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Provider</Label>
                      <Input
                        value={formData.provider}
                        onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                        placeholder="e.g., BESCOM"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Payment URL</Label>
                    <Input
                      value={formData.payment_url}
                      onChange={(e) => setFormData({ ...formData, payment_url: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <Label>Auto-pay Enabled</Label>
                    <Switch
                      checked={formData.is_autopay}
                      onCheckedChange={(v) => setFormData({ ...formData, is_autopay: v })}
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">
                      Cancel
                    </Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingBill ? 'Update' : 'Add'} Bill
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bills Grid */}
        {bills.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No bills added"
            description="Add your recurring bills to get due date reminders and quick payment links"
            actionLabel="Add Bill"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bills.map((bill, index) => {
              const status = getBillStatus(bill);
              return (
                <motion.div
                  key={bill.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{getCategoryIcon(bill.category)}</span>
                          <div>
                            <CardTitle className="text-base">{bill.name}</CardTitle>
                            {bill.provider && (
                              <p className="text-xs text-slate-400">{bill.provider}</p>
                            )}
                          </div>
                        </div>
                        <Badge className={status.color}>{status.label}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-slate-800 mb-4">
                        ₹{bill.amount?.toLocaleString()}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(bill)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(bill.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        {bill.payment_url && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => window.open(bill.payment_url, '_blank')}
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Pay Now
                          </Button>
                        )}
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