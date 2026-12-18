import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './styles.css';
import { Layout } from '@/components/layout';
import { Login } from '@/pages/login';
import { Automations } from '@/pages/automations';
import { AutomationForm } from '@/pages/automation-form';
import { Activity } from '@/pages/activity';
import { Settings } from '@/pages/settings';
import { NotFound } from '@/pages/not-found';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename="/admin">
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Automations />} />
          <Route path="automations/new" element={<AutomationForm />} />
          <Route path="automations/:id" element={<AutomationForm />} />
          <Route path="activity" element={<Activity />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
