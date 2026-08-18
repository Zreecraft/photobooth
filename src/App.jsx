import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/layout/Sidebar';
import { CategoryFramePage } from './pages/CategoryFramePage';
import { TemplateFramePage } from './pages/TemplateFramePage';
import { BoothModePage } from './pages/BoothModePage';

export default function App() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-[260px]">
        <Routes>
          <Route path="/" element={<Navigate to="/templates" replace />} />
          <Route path="/categories" element={<CategoryFramePage />} />
          <Route path="/templates" element={<TemplateFramePage />} />
          <Route path="/templates/new" element={<TemplateFramePage />} />
          <Route path="/templates/:id/edit" element={<TemplateFramePage />} />
          <Route path="/booth" element={<BoothModePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
