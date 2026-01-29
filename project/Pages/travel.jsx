import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, differenceInDays } from 'date-fns';
import { Plus, Plane, Hotel, Utensils, Map, Edit2, Trash2, ExternalLink, Users, Calendar } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const statusOptions = [
  { value: 'planning', label: 'Planning', color: 'bg-blue-100 text-blue-700' },
  { value: 'booked', label: 'Booked', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'completed', label: 'Completed', color: 'bg-slate-100 text-slate-600' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-700' },
];

const bookingLinks = {
  flights: [
    { name: 'MakeMyTrip', url: 'https://www.makemytrip.com/flights/' },
    { name: 'Goibibo', url: 'https://www.goibibo.com/flights/' },
    { name: 'Skyscanner', url: 'https://www.skyscanner.co.in/' },
  ],
  hotels: [
    { name: 'Booking.com', url: 'https://www.booking.com/' },
    { name: 'Airbnb', url: 'https://www.airbnb.co.in/' },
    { name: 'OYO', url: 'https://www.oyorooms.com/' },
  ],
  activities: [
    { name: 'TripAdvisor', url: 'https://www.tripadvisor.in/' },
    { name: 'Viator', url: 'https://www.viator.com/' },
    { name: 'Klook', url: 'https://www.klook.com/' },
  ],
};

export default function Travel() {
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState({
    destination: '',
    start_date: '',
    end_date: '',
    total_budget: '',
    transport_budget: '',
    accommodation_budget: '',
    food_budget: '',
    activities_budget: '',
    saved_amount: '',
    travelers: 2,
    use_emi: false,
    emi_months: 6,
    status: 'planning',
    notes: ''
  });

  const queryClient = useQueryClient();

  const { data: travelPlans = [], isLoading } = useQuery({
    queryKey: ['travelPlans'],
    queryFn: () => base44.entities.TravelPlan.list('-start_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.TravelPlan.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['travelPlans'] });
      resetForm();
      toast.success('Travel plan created');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TravelPlan.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['travelPlans'] });
      resetForm();
      toast.success('Travel plan updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.TravelPlan.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['travelPlans'] });
      toast.success('Travel plan deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingPlan(null);
    setFormData({
      destination: '',
      start_date: '',
      end_date: '',
      total_budget: '',
      transport_budget: '',
      accommodation_budget: '',
      food_budget: '',
      activities_budget: '',
      saved_amount: '',
      travelers: 2,
      use_emi: false,
      emi_months: 6,
      status: 'planning',
      notes: ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      total_budget: parseFloat(formData.total_budget),
      transport_budget: parseFloat(formData.transport_budget) || 0,
      accommodation_budget: parseFloat(formData.accommodation_budget) || 0,
      food_budget: parseFloat(formData.food_budget) || 0,
      activities_budget: parseFloat(formData.activities_budget) || 0,
      saved_amount: parseFloat(formData.saved_amount) || 0,
      travelers: parseInt(formData.travelers),
      emi_months: formData.use_emi ? parseInt(formData.emi_months) : null
    };
    if (editingPlan) {
      updateMutation.mutate({ id: editingPlan.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setFormData({
      destination: plan.destination,
      start_date: plan.start_date,
      end_date: plan.end_date || '',
      total_budget: plan.total_budget?.toString() || '',
      transport_budget: plan.transport_budget?.toString() || '',
      accommodation_budget: plan.accommodation_budget?.toString() || '',
      food_budget: plan.food_budget?.toString() || '',
      activities_budget: plan.activities_budget?.toString() || '',
      saved_amount: plan.saved_amount?.toString() || '',
      travelers: plan.travelers || 2,
      use_emi: plan.use_emi || false,
      emi_months: plan.emi_months || 6,
      status: plan.status || 'planning',
      notes: plan.notes || ''
    });
    setShowForm(true);
  };

  const getStatusStyle = (status) => statusOptions.find(s => s.value === status)?.color || '';

  const getDaysUntil = (startDate) => {
    if (!startDate) return null;
    const days = differenceInDays(new Date(startDate), new Date());
    if (days < 0) return 'Past';
    if (days === 0) return 'Today!';
    return `${days} days away`;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Travel Planning" 
          subtitle={`${travelPlans.filter(p => p.status !== 'completed' && p.status !== 'cancelled').length} upcoming trips`}
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Plan Trip
          </Button>
        </PageHeader>

        {/* Quick Booking Links */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Booking Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-2 flex items-center gap-2">
                  <Plane className="w-4 h-4" /> Flights
                </p>
                <div className="flex flex-wrap gap-2">
                  {bookingLinks.flights.map(link => (
                    <Button key={link.name} variant="outline" size="sm" onClick={() => window.open(link.url, '_blank')}>
                      {link.name}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500 mb-2 flex items-center gap-2">
                  <Hotel className="w-4 h-4" /> Hotels
                </p>
                <div className="flex flex-wrap gap-2">
                  {bookingLinks.hotels.map(link => (
                    <Button key={link.name} variant="outline" size="sm" onClick={() => window.open(link.url, '_blank')}>
                      {link.name}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500 mb-2 flex items-center gap-2">
                  <Map className="w-4 h-4" /> Activities
                </p>
                <div className="flex flex-wrap gap-2">
                  {bookingLinks.activities.map(link => (
                    <Button key={link.name} variant="outline" size="sm" onClick={() => window.open(link.url, '_blank')}>
                      {link.name}
                    </Button>
                  ))}
                </div>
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
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
              onClick={resetForm}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-xl shadow-xl my-8 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-6">
                  {editingPlan ? 'Edit Trip' : 'Plan New Trip'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Destination</Label>
                    <Input
                      value={formData.destination}
                      onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                      placeholder="e.g., Goa, Manali, Kerala"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input
                        type="date"
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <Input
                        type="date"
                        value={formData.end_date}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Travelers</Label>
                      <Input
                        type="number"
                        min="1"
                        value={formData.travelers}
                        onChange={(e) => setFormData({ ...formData, travelers: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {statusOptions.map(s => (
                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <h4 className="font-medium text-slate-700 mb-3">Budget Breakdown</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Total Budget (₹)</Label>
                        <Input
                          type="number"
                          value={formData.total_budget}
                          onChange={(e) => setFormData({ ...formData, total_budget: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Saved So Far (₹)</Label>
                        <Input
                          type="number"
                          value={formData.saved_amount}
                          onChange={(e) => setFormData({ ...formData, saved_amount: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Transport (₹)</Label>
                        <Input
                          type="number"
                          value={formData.transport_budget}
                          onChange={(e) => setFormData({ ...formData, transport_budget: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Accommodation (₹)</Label>
                        <Input
                          type="number"
                          value={formData.accommodation_budget}
                          onChange={(e) => setFormData({ ...formData, accommodation_budget: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Food (₹)</Label>
                        <Input
                          type="number"
                          value={formData.food_budget}
                          onChange={(e) => setFormData({ ...formData, food_budget: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Activities (₹)</Label>
                        <Input
                          type="number"
                          value={formData.activities_budget}
                          onChange={(e) => setFormData({ ...formData, activities_budget: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div>
                      <Label>Plan with EMI?</Label>
                      <p className="text-xs text-slate-400">Split payment over months</p>
                    </div>
                    <Switch
                      checked={formData.use_emi}
                      onCheckedChange={(v) => setFormData({ ...formData, use_emi: v })}
                    />
                  </div>
                  
                  {formData.use_emi && (
                    <div className="space-y-2">
                      <Label>EMI Duration (months)</Label>
                      <Select value={formData.emi_months?.toString()} onValueChange={(v) => setFormData({ ...formData, emi_months: parseInt(v) })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {[3, 6, 9, 12].map(m => (
                            <SelectItem key={m} value={m.toString()}>{m} months</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formData.total_budget && (
                        <p className="text-sm text-emerald-600">
                          EMI: ₹{(parseFloat(formData.total_budget) / parseInt(formData.emi_months)).toLocaleString()}/month
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Itinerary, packing list, important info..."
                      rows={2}
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingPlan ? 'Update' : 'Create'} Trip
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Travel Plans */}
        {travelPlans.length === 0 ? (
          <EmptyState
            icon={Plane}
            title="No travel plans yet"
            description="Start planning your next family vacation or getaway"
            actionLabel="Plan Trip"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {travelPlans.map((plan, index) => {
              const progress = plan.total_budget > 0 
                ? ((plan.saved_amount || 0) / plan.total_budget) * 100 
                : 0;
              const daysUntil = getDaysUntil(plan.start_date);

              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="hover:shadow-md transition-shadow overflow-hidden">
                    <div className="h-2 bg-gradient-to-r from-emerald-400 to-blue-500" />
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-xl flex items-center gap-2">
                            ✈️ {plan.destination}
                          </CardTitle>
                          <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {format(new Date(plan.start_date), 'MMM d')}
                              {plan.end_date && ` - ${format(new Date(plan.end_date), 'MMM d, yyyy')}`}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {plan.travelers || 1}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={getStatusStyle(plan.status)}>{plan.status}</Badge>
                          {daysUntil && plan.status === 'planning' && (
                            <p className="text-xs text-slate-400 mt-1">{daysUntil}</p>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-slate-500">₹{(plan.saved_amount || 0).toLocaleString()} saved</span>
                          <span className="font-semibold">₹{plan.total_budget?.toLocaleString()}</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-slate-50">
                          <Plane className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                          <p className="text-xs text-slate-500">Transport</p>
                          <p className="text-sm font-medium">₹{(plan.transport_budget || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-50">
                          <Hotel className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                          <p className="text-xs text-slate-500">Stay</p>
                          <p className="text-sm font-medium">₹{(plan.accommodation_budget || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-50">
                          <Utensils className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                          <p className="text-xs text-slate-500">Food</p>
                          <p className="text-sm font-medium">₹{(plan.food_budget || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-50">
                          <Map className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                          <p className="text-xs text-slate-500">Activities</p>
                          <p className="text-sm font-medium">₹{(plan.activities_budget || 0).toLocaleString()}</p>
                        </div>
                      </div>

                      {plan.use_emi && (
                        <div className="p-3 rounded-lg bg-blue-50 text-sm">
                          <p className="font-medium text-blue-700">EMI Plan</p>
                          <p className="text-blue-600">
                            ₹{(plan.total_budget / plan.emi_months).toLocaleString()}/month for {plan.emi_months} months
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(plan)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(plan.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const amount = prompt('Add savings amount:');
                            if (amount && !isNaN(parseFloat(amount))) {
                              updateMutation.mutate({
                                id: plan.id,
                                data: { ...plan, saved_amount: (plan.saved_amount || 0) + parseFloat(amount) }
                              });
                            }
                          }}
                        >
                          + Add Savings
                        </Button>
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