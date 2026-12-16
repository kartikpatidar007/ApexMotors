import { Mail, MapPin, Phone } from 'lucide-react';
import { fetchPublicCms } from '@/services/api';
import { EnquiryForm } from '@/features/enquiries/EnquiryForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  let setting: any = null;
  try {
    const res = await fetchPublicCms();
    setting = res.data.siteSetting;
  } catch {
    // ignore
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Showroom Concierge
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
          Contact {setting?.dealershipName || 'Apex Motors'}
        </h1>
        <p className="text-slate-600">
          Have a question about a vehicle, trade-in valuation, or finance options? Send us a
          message or visit our indoor showroom.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-950">Showroom Address</p>
                  <p className="text-slate-600">
                    {setting?.address || '420 Parramatta Road, Burwood NSW 2134'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-950">Phone</p>
                  <p className="text-slate-600">{setting?.phone || '+61 2 9000 4500'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-950">Email</p>
                  <p className="text-slate-600">
                    {setting?.email || 'concierge@apexmotors.example.com'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Send Us a Message</CardTitle>
            </CardHeader>
            <CardContent>
              <EnquiryForm defaultType="general" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
