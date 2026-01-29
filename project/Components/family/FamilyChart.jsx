import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Send, MessageCircle, X, Bell, AlertCircle, Target, Receipt } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const messageIcons = {
  chat: MessageCircle,
  payment_reminder: Bell,
  bill_alert: AlertCircle,
  goal_update: Target,
  expense_query: Receipt
};

export default function FamilyChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('chat');
  const [user, setUser] = useState(null);
  const scrollRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        console.log('User not logged in');
      }
    };
    fetchUser();
  }, []);

  const { data: messages = [] } = useQuery({
    queryKey: ['familyMessages'],
    queryFn: () => base44.entities.FamilyMessage.list('-created_date', 100),
    refetchInterval: 5000,
  });

  const sendMutation = useMutation({
    mutationFn: (data) => base44.entities.FamilyMessage.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMessages'] });
      setMessage('');
      setMessageType('chat');
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => base44.entities.FamilyMessage.update(id, { is_read: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMessages'] });
    },
  });

  const handleSend = () => {
    if (!message.trim() || !user) return;
    
    sendMutation.mutate({
      message: message.trim(),
      type: messageType,
      sender_email: user.email,
      sender_name: user.full_name || user.email,
      is_read: false
    });
  };

  const handleMarkAllRead = () => {
    messages.filter(m => !m.is_read).forEach(m => {
      markReadMutation.mutate(m.id);
    });
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const unreadCount = messages.filter(m => !m.is_read && m.sender_email !== user?.email).length;

  return (
    <>
      {/* Floating Button */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="fixed bottom-6 right-6 z-40"
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          className="w-16 h-16 rounded-full shadow-lg bg-emerald-600 hover:bg-emerald-700"
        >
          <MessageCircle className="w-6 h-6" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 bg-red-500 text-white border-2 border-white">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </motion.div>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-96 h-[600px] bg-white rounded-2xl shadow-2xl z-50 flex flex-col border border-slate-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b bg-emerald-50">
              <div>
                <h3 className="font-semibold text-slate-800">Family Chat</h3>
                <p className="text-xs text-slate-500">Stay connected with family</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
                    <span className="text-xs">Mark all read</span>
                  </Button>
                )}
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              <div className="space-y-3">
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No messages yet</p>
                    <p className="text-xs mt-1">Start a conversation</p>
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isOwn = msg.sender_email === user?.email;
                    const Icon = messageIcons[msg.type] || MessageCircle;

                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}
                      >
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className={isOwn ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}>
                            {msg.sender_name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`flex-1 ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                            isOwn ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'
                          }`}>
                            {msg.type !== 'chat' && (
                              <div className="flex items-center gap-1 text-xs opacity-75 mb-1">
                                <Icon className="w-3 h-3" />
                                <span>{msg.type.replace('_', ' ')}</span>
                              </div>
                            )}
                            <p className="text-sm">{msg.message}</p>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                            <span>{msg.sender_name.split(' ')[0]}</span>
                            <span>•</span>
                            <span>{format(new Date(msg.created_date), 'HH:mm')}</span>
                            {!msg.is_read && !isOwn && (
                              <Badge className="bg-red-500 text-white text-[10px] px-1 py-0">new</Badge>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t bg-slate-50">
              <div className="flex gap-2 mb-2">
                <Select value={messageType} onValueChange={setMessageType}>
                  <SelectTrigger className="w-40 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chat">💬 Chat</SelectItem>
                    <SelectItem value="payment_reminder">🔔 Payment</SelectItem>
                    <SelectItem value="bill_alert">⚠️ Bill Alert</SelectItem>
                    <SelectItem value="goal_update">🎯 Goal Update</SelectItem>
                    <SelectItem value="expense_query">📝 Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Type a message..."
                  className="flex-1"
                />
                <Button 
                  onClick={handleSend}
                  disabled={!message.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}