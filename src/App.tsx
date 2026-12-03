import React from 'react';
import { HRMSProvider, useHRMS } from './context/HRMSContext';
import { LoginScreen } from './components/auth/LoginScreen';
import { AppShell } from './components/layout/AppShell';
import { OverviewModule } from './components/modules/OverviewModule';
import { StaffSyncAI } from './components/ai/StaffSyncAI';
import { LeaveModule } from './components/modules/LeaveModule';
import { AttendanceModule } from './components/modules/AttendanceModule';
import { PayrollModule } from './components/modules/PayrollModule';
import { PoliciesModule } from './components/modules/PoliciesModule';
import { RequestsModule } from './components/modules/RequestsModule';

const MainApp: React.FC = () => {
  const { state, activeModule } = useHRMS();

  if (!state.isAuthenticated) {
    return <LoginScreen />;
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewModule />;
      case 'ai-assistant':
        return (
          <div className="h-[calc(100vh-4rem)] w-full">
            <StaffSyncAI mode="page" />
          </div>
        );
      case 'leave':
        return <LeaveModule />;
      case 'attendance':
        return <AttendanceModule />;
      case 'payroll':
        return <PayrollModule />;
      case 'policies':
        return <PoliciesModule />;
      case 'requests':
        return <RequestsModule />;
      default:
        return <OverviewModule />;
    }
  };

  return <AppShell>{renderModule()}</AppShell>;
};

export function App() {
  return (
    <HRMSProvider>
      <MainApp />
    </HRMSProvider>
  );
}

export default App;
