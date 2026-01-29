import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, differenceInDays } from 'date-fns';
import { Plus, Shield, Calendar, ExternalLink, Edit2, Trash2, Users, AlertTriangle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const insuranceTypes = [
  { value: 'health', label: 'Health Insurance', icon: '🏥' },
  { value: 'life', label: 'Life Insurance', icon: '❤️' },
  { value: 'vehicle', label: 'Vehicle Insurance', icon: '🚗' },
  { value: 'home', label: 'Home Insurance', icon: '🏠' },
  { value: 'travel', label: 'Travel Insurance', icon: '✈️' },
  { value: 'other', label: 'Other', icon: '📋' },
];

const frequencyOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half Yearly' },
  { value: 'yearly', label: 'Yearly' },
];

export default function Insurance() {
  const [showForm, setShowForm] = useState(false);
  const [editingInsurance, setEditingInsurance] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'health',
    provider: '',
    policy_number: '',
    premium_amount: '',
    premium_frequency: 'yearly',
    coverage_amount: '',
    renewal_date: '',
    payment_url: '',
    members_covered: []
  });
  const [memberInput, setMemberInput] = useState('');

  const queryClient = useQueryClient();

  const { data: insurances = [], isLoading } = useQuery({
    queryKey: ['insurances'],
    queryFn: () => base44.entities.Insurance.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Insurance.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurances'] });
      resetForm();
      toast.success('Insurance policy added');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Insurance.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurances'] });
      resetForm();
      toast.success('Insurance policy updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Insurance.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurances'] });
      toast.success('Insurance policy deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingInsurance(null);
    setFormData({
      name: '',
      type: 'health',
      provider: '',
      policy_number: '',
      premium_amount: '',
      premium_frequency: 'yearly',
      coverage_amount: '',
      renewal_date: '',
      payment_url: '',
      members_covered: []
    });
    setMemberInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      premium_amount: parseFloat(formData.premium_amount),
      coverage_amount: formData.coverage_amount ? parseFloat(formData.coverage_amount) : null
    };
    if (editingInsurance) {
      updateMutation.mutate({ id: editingInsurance.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (insurance) => {
    setEditingInsurance(insurance);
    setFormData({
      name: insurance.name,
      type: insurance.type,
      provider: insurance.provider || '',
      policy_number: insurance.policy_number || '',
      premium_amount: insurance.premium_amount?.toString() || '',
      premium_frequency: insurance.premium_frequency || 'yearly',
      coverage_amount: insurance.coverage_amount?.toString() || '',
      renewal_date: insurance.renewal_date || '',
      payment_url: insurance.payment_url || '',
      members_covered: insurance.members_covered || []
    });
    setShowForm(true);
  };

  const addMember = () => {
    if (memberInput.trim()) {
      setFormData({ ...formData, members_covered: [...formData.members_covered, memberInput.trim()] });
      setMemberInput('');
    }
  };

  const removeMember = (index) => {
    setFormData({
      ...formData,
      members_covered: formData.members_covered.filter((_, i) => i !== index)
    });
  };

  const getTypeIcon = (type) => insuranceTypes.find(t => t.value === type)?.icon || '📋';

  const getRenewalStatus = (renewalDate) => {
    if (!renewalDate) return null;
    const days = differenceInDays(new Date(renewalDate), new Date());
    if (days < 0) return { label: 'Expired', color: 'bg-red-100 text-red-700' };
    if (days <= 30) return { label: `${days}d to renewal`, color: 'bg-amber-100 text-amber-700' };
    return { label: format(new Date(renewalDate), 'MMM d, yyyy'), color: 'bg-slate-100 text-slate-600' };
  };

  const totalAnnualPremium = insurances.reduce((sum, ins) => {
    const multiplier = {
      monthly: 12,
      quarterly: 4,
      half_yearly: 2,
      yearly: 1
    }[ins.premium_frequency] || 1;
    return sum + ((ins.premium_amount || 0) * multiplier);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Insurance Management" 
          subtitle={`${insurances.length} policies • ₹${totalAnnualPremium.toLocaleString()}/year`}
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Policy
          </Button>
        </PageHeader>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
              onClick={resetForm}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl my-8"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-6">
                  {editingInsurance ? 'Edit Policy' : 'Add Insurance Policy'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2">
                      <Label>Policy Name</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Family Health Insurance"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {insuranceTypes.map(t => (
                            <SelectItem key={t.value} value={t.value}>{t.icon} {t.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Provider</Label>
                      <Input
                        value={formData.provider}
                        onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                        placeholder="e.g., HDFC Ergo"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Premium (₹)</Label>
                      <Input
                        type="number"
                        value={formData.premium_amount}
                        onChange={(e) => setFormData({ ...formData, premium_amount: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Frequency</Label>
                      <Select value={formData.premium_frequency} onValueChange={(v) => setFormData({ ...formData, premium_frequency: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {frequencyOptions.map(f => (
                            <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Coverage Amount (₹)</Label>
                      <Input
                        type="number"
                        value={formData.coverage_amount}
                        onChange={(e) => setFormData({ ...formData, coverage_amount: e.target.value })}
                        placeholder="Optional"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Renewal Date</Label>
                      <Input
                        type="date"
                        value={formData.renewal_date}
                        onChange={(e) => setFormData({ ...formData, renewal_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label>Payment URL</Label>
                      <Input
                        value={formData.payment_url}
                        onChange={(e) => setFormData({ ...formData, payment_url: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label>Members Covered</Label>
                      <div className="flex gap-2">
                        <Input
                          value={memberInput}
                          onChange={(e) => setMemberInput(e.target.value)}
                          placeholder="Add member name"
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addMember())}
                        />
                        <Button type="button" variant="outline" onClick={addMember}>Add</Button>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.members_covered.map((member, i) => (
                          <Badge key={i} variant="secondary" className="gap-1">
                            {member}
                            <button type="button" onClick={() => removeMember(i)} className="ml-1 hover:text-red-500">×</button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingInsurance ? 'Update' : 'Add'} Policy
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Insurance Cards */}
        {insurances.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No insurance policies"
            description="Track all your insurance policies, premiums, and renewal dates in one place"
            actionLabel="Add Policy"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {insurances.map((insurance, index) => {
              const status = getRenewalStatus(insurance.renewal_date);
              return (
                <motion.div
                  key={insurance.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{getTypeIcon(insurance.type)}</span>
                          <div>
                            <CardTitle className="text-lg">{insurance.name}</CardTitle>
                            <p className="text-sm text-slate-400">{insurance.provider}</p>
                          </div>
                        </div>
                        {status && <Badge className={status.color}>{status.label}</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-slate-400">Premium</p>
                          <p className="text-lg font-bold text-slate-800">
                            ₹{insurance.premium_amount?.toLocaleString()}
                            <span className="text-xs font-normal text-slate-400">
                              /{insurance.premium_frequency?.replace('_', '-')}
                            </span>
                          </p>
                        </div>
                        {insurance.coverage_amount && (
                          <div>
                            <p className="text-xs text-slate-400">Coverage</p>
                            <p className="text-lg font-bold text-emerald-600">
                              ₹{insurance.coverage_amount?.toLocaleString()}
                            </p>
                          </div>
                        )}
                      </div>
                      {insurance.members_covered?.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <div className="flex flex-wrap gap-1">
                            {insurance.members_covered.map((m, i) => (
                              <Badge key={i} variant="outline" className="text-xs">{m}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(insurance)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(insurance.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        {insurance.payment_url && (
                          <Button variant="outline" size="sm" onClick={() => window.open(insurance.payment_url, '_blank')}>
                            <ExternalLink className="w-4 h-4 mr-2" />Pay Premium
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