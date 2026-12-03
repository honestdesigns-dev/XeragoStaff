import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';

export const ProfileModule: React.FC = () => {
  const { currentUser, updateProfile, showToast } = useHRMS();

  const [phone, setPhone] = useState(currentUser.phone);
  const [location, setLocation] = useState(currentUser.location);
  const [emergencyName, setEmergencyName] = useState(currentUser.emergencyContactName);
  const [emergencyPhone, setEmergencyPhone] = useState(currentUser.emergencyContactPhone);
  const [showSensitive, setShowSensitive] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const hasChanges =
    phone !== currentUser.phone ||
    location !== currentUser.location ||
    emergencyName !== currentUser.emergencyContactName ||
    emergencyPhone !== currentUser.emergencyContactPhone;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      phone: phone.trim(),
      location: location.trim(),
      emergencyContactName: emergencyName.trim(),
      emergencyContactPhone: emergencyPhone.trim(),
    });
  };

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    showToast('info', `${label} copied to clipboard.`);
    setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Full-Width Horizontal Profile Header Card */}
      <section className="overflow-hidden rounded-xl border border-[#DDE3EA] bg-white shadow-xs">
        <div
          className="h-28 w-full sm:h-32"
          style={{ background: 'linear-gradient(90deg, rgb(14, 44, 87), rgb(30, 96, 189))' }}
        />

        <div className="px-6 pb-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="-mt-12 relative w-fit">
                <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#249E5E] text-3xl font-bold text-white ring-4 ring-white shadow-md">
                  {currentUser.avatarInitials}
                </span>
                <span
                  title="Active"
                  className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-[#249E5E]"
                />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F]">
                    {currentUser.name}
                  </h1>
                  <span className="rounded-full bg-[#EFFAF3] px-2.5 py-0.5 text-xs font-bold text-[#249E5E]">
                    {currentUser.status}
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-medium text-[#5B6780]">
                  {currentUser.title} • {currentUser.department}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pb-1">
              <span className="rounded-md bg-[#F2F5F9] px-3 py-1.5 font-mono text-xs font-bold text-[#1F1F1F]">
                ID: {currentUser.employeeCode}
              </span>
              <span className="rounded-md bg-[#F2F5F9] px-3 py-1.5 text-xs font-semibold text-[#5B6780]">
                {currentUser.employmentType} • {currentUser.workMode}
              </span>
            </div>
          </div>

          {/* 4-Column Quick Overview Bar */}
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#EEF2F6] pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#7A869A]">Work Email</dt>
              <dd className="mt-1 truncate text-sm font-semibold text-[#1F1F1F]">{currentUser.email}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#7A869A]">Location</dt>
              <dd className="mt-1 text-sm font-semibold text-[#1F1F1F]">{currentUser.location}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#7A869A]">Reporting Manager</dt>
              <dd className="mt-1 text-sm font-semibold text-[#1F1F1F]">{currentUser.managerName}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#7A869A]">Date of Joining</dt>
              <dd className="mt-1 text-sm font-semibold text-[#1F1F1F]">{currentUser.joinDate}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main 2-Column Content Grid (All Information Visible Without Hidden Tabs) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left (7 cols): Editable Contact & Emergency Info */}
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[#DDE3EA] bg-white p-6 shadow-xs lg:col-span-7 space-y-6"
        >
          <div className="border-b border-[#EEF2F6] pb-4">
            <h2 className="text-base font-bold text-[#1F1F1F]">Contact & Emergency Details</h2>
            <p className="mt-0.5 text-xs text-[#5B6780]">
              Update your personal phone, location, and emergency contact information.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-bold text-[#1F1F1F]">
                Mobile Number
              </label>
              <input
                id="prof-phone"
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-location" className="block text-xs font-bold text-[#1F1F1F]">
                Work Location
              </label>
              <input
                id="prof-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-em-name" className="block text-xs font-bold text-[#1F1F1F]">
                Emergency Contact Name
              </label>
              <input
                id="prof-em-name"
                type="text"
                required
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-em-phone" className="block text-xs font-bold text-[#1F1F1F]">
                Emergency Contact Phone
              </label>
              <input
                id="prof-em-phone"
                type="text"
                required
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3.5 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
            <span className="text-xs text-[#5B6780]">
              {hasChanges ? 'Unsaved changes ready to save.' : 'All contact details are saved.'}
            </span>
            <button
              type="submit"
              className="btn-xerago-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold"
            >
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        </form>

        {/* Right (5 cols): Bank & Statutory + Reporting Line */}
        <div className="space-y-6 lg:col-span-5">
          {/* Bank & Statutory Card */}
          <div className="rounded-xl border border-[#DDE3EA] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF2F6] pb-3.5">
              <h2 className="text-base font-bold text-[#1F1F1F]">Bank & Statutory</h2>
              <button
                type="button"
                onClick={() => setShowSensitive(!showSensitive)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#249E5E] hover:underline"
              >
                {showSensitive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showSensitive ? 'Hide' : 'Reveal'}
              </button>
            </div>

            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#5B6780]">Bank Account</dt>
                <dd className="font-mono font-semibold text-[#1F1F1F]">
                  {currentUser.bankName} • {showSensitive ? '5010 0291 4821' : currentUser.bankAccountMasked}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5B6780]">PAN Number</dt>
                <dd className="font-mono font-semibold text-[#1F1F1F]">
                  {showSensitive ? 'ABCPS8492F' : currentUser.panMasked}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5B6780]">EPF UAN</dt>
                <dd className="flex items-center gap-1.5 font-mono font-semibold text-[#1F1F1F]">
                  {currentUser.uanNumber}
                  <button
                    type="button"
                    onClick={() => handleCopy('UAN Number', currentUser.uanNumber)}
                    className="rounded p-1 text-[#5B6780] hover:bg-[#F2F5F9] hover:text-[#1F1F1F]"
                    title="Copy UAN"
                  >
                    {copiedField === 'UAN Number' ? (
                      <Check className="h-3.5 w-3.5 text-[#249E5E]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </dd>
              </div>
            </dl>

            <div className="flex items-start gap-2 rounded-lg bg-[#F5F7FA] p-3 text-[11px] text-[#5B6780]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#249E5E]" />
              <span>Encrypted and visible only to you and Payroll Operations.</span>
            </div>
          </div>

          {/* Shift & Reporting Card */}
          <div className="rounded-xl border border-[#DDE3EA] bg-white p-6 shadow-xs space-y-4">
            <h2 className="border-b border-[#EEF2F6] pb-3.5 text-base font-bold text-[#1F1F1F]">
              Work & Reporting Line
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#5B6780]">Standard Shift</dt>
                <dd className="font-semibold text-[#1F1F1F]">09:30 AM – 06:30 PM IST</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5B6780]">Biometric Terminal</dt>
                <dd className="font-semibold text-[#1F1F1F]">Chennai Office • Gate A</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5B6780]">Direct Manager</dt>
                <dd className="font-semibold text-[#1F1F1F]">{currentUser.managerName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5B6780]">Department Head</dt>
                <dd className="font-semibold text-[#1F1F1F]">Suresh Iyer (VP Product)</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};
