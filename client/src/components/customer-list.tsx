import { Link } from "wouter";
import { type Customer } from "@shared/schema";
import { Phone, Users, Heart, Briefcase, AlertTriangle, Gavel, User } from "lucide-react";
import { clsx } from "clsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useUpdateCustomerTone } from "@/hooks/use-customers";

interface CustomerListProps {
  customers: Customer[];
}

const toneOptions = [
  { value: "friendly", label: "دوستانه", icon: Heart, color: "text-green-600" },
  { value: "formal", label: "رسمی", icon: Briefcase, color: "text-blue-600" },
  { value: "firm", label: "قاطع", icon: AlertTriangle, color: "text-orange-600" },
  { value: "legal_warning", label: "حقوقی", icon: Gavel, color: "text-red-600" },
];

export function CustomerList({ customers }: CustomerListProps) {
  if (customers.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Users className="text-gray-400" size={32} />
        </div>
        <h3 className="text-lg font-medium text-gray-900">مشتری‌ای یافت نشد</h3>
        <p className="text-gray-500 mt-1">برای شروع، یک مشتری جدید اضافه کنید.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-100">
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider">مشتری</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider">وضعیت</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider">مبلغ بدهی</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider">ریسک</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider">لحن مکالمه</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 tracking-wider text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((customer) => (
              <tr key={customer.id} className="group hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <Link href={`/customer/${customer.id}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                      {customer.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900" data-testid={`text-name-${customer.id}`}>{customer.name}</p>
                      <p className="text-xs text-gray-500">{customer.phoneNumber}</p>
                      {customer.nationalId && (
                        <p className="text-xs text-muted-foreground">کد ملی: {customer.nationalId}</p>
                      )}
                    </div>
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={customer.status || 'pending'} />
                </td>
                <td className="px-6 py-4">
                  <span className="font-mono font-medium text-gray-900">
                    {Number(customer.debtAmount).toLocaleString('en-US', { style: 'currency', currency: customer.currency || 'USD' })}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <RiskBadge score={customer.riskScore || 0} />
                </td>
                <td className="px-6 py-4">
                  <ToneSelector 
                    customerId={customer.id} 
                    currentTone={customer.conversationTone || "friendly"} 
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link href={`/customer/${customer.id}`}>
                      <Button variant="outline" size="sm" data-testid={`button-profile-${customer.id}`}>
                        <User size={14} className="ml-1" />
                        پروفایل
                      </Button>
                    </Link>
                    <Link href={`/call/${customer.id}`}>
                      <Button size="sm" data-testid={`button-call-${customer.id}`}>
                        <Phone size={14} className="ml-1" />
                        تماس
                      </Button>
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    contacted: "bg-blue-100 text-blue-700",
    promised_to_pay: "bg-purple-100 text-purple-700",
    paid: "bg-green-100 text-green-700",
    unreachable: "bg-red-100 text-red-700",
  };

  const labels: Record<string, string> = {
    pending: "در انتظار",
    contacted: "تماس گرفته شده",
    promised_to_pay: "قول پرداخت",
    paid: "پرداخت شده",
    unreachable: "دسترسی ناپذیر",
  };

  return (
    <span className={clsx("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", styles[status] || styles.pending)}>
      {labels[status] || status}
    </span>
  );
}

function RiskBadge({ score }: { score: number }) {
  let color = "text-green-600 bg-green-50";
  if (score > 40) color = "text-yellow-600 bg-yellow-50";
  if (score > 70) color = "text-red-600 bg-red-50";

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div 
          className={clsx("h-full rounded-full", {
            "bg-green-500": score <= 40,
            "bg-yellow-500": score > 40 && score <= 70,
            "bg-red-500": score > 70,
          })} 
          style={{ width: `${score}%` }} 
        />
      </div>
      <span className="text-xs font-medium text-gray-600">{score}%</span>
    </div>
  );
}

function ToneSelector({ customerId, currentTone }: { 
  customerId: number; 
  currentTone: string; 
}) {
  const updateTone = useUpdateCustomerTone();
  const currentOption = toneOptions.find(o => o.value === currentTone) || toneOptions[0];
  const Icon = currentOption.icon;
  
  const handleToneChange = (newTone: string) => {
    updateTone.mutate({ id: customerId, tone: newTone });
  };
  
  return (
    <Select value={currentTone} onValueChange={handleToneChange} disabled={updateTone.isPending}>
      <SelectTrigger 
        className="w-32" 
        data-testid={`select-tone-${customerId}`}
      >
        <SelectValue>
          <div className="flex items-center gap-2">
            <Icon size={14} className={currentOption.color} />
            <span className="text-sm">{currentOption.label}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {toneOptions.map((option) => (
          <SelectItem key={option.value} value={option.value} data-testid={`option-tone-${option.value}`}>
            <div className="flex items-center gap-2">
              <option.icon size={14} className={option.color} />
              <span>{option.label}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
