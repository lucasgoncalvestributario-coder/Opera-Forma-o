/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  User, MapPin, GraduationCap, DollarSign, Settings, List, 
  LayoutGrid, Plus, Trash2, Search, RefreshCcw, 
  Download, Camera, CheckCircle2, AlertCircle, FileDown, Briefcase, BedDouble, Pencil, X,
  TrendingUp, Target, BarChart3, PieChart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- CONFIGURAÇÕES PADRÃO ---
const DEFAULT_SETTINGS = {
  baseSalary: 1600,
  commissionValue: 150,
  commissionThreshold: 10,
  bonusEAD15: 300,
  bonusGeneral25: 400,
  bonusGeneral35: 600,
  tripValue: 400,
  studentRateLow: 100,
  studentRateMedium: 150,
  studentRateHigh: 200,
  monthlyGoal: 30, // Meta padrão de 30 alunos
  yearlyGoal: 360, // Meta padrão de 360 alunos
  extraBonuses: [] as { id: number, label: string, value: number }[]
};

export default function App() {
  const [isAppReady, setIsAppReady] = useState(false);
  
  useEffect(() => {
    // Simulando um carregamento premium para a logo aparecer
    const timer = setTimeout(() => setIsAppReady(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  // --- ESTADOS ---
  const [activeTab, setActiveTab] = useState('resumo');
  const [sales, setSales] = useState(() => {
    const saved = localStorage.getItem('vendas_lucas');
    let data = saved ? JSON.parse(saved) : [];
    // Filtro de segurança solicitado: Remover Lucas e Fulano se existirem
    return data.filter((s: any) => 
      s.name.toLowerCase() !== 'lucas' && 
      s.name.toLowerCase() !== 'fulano'
    );
  });
  const [trips, setTrips] = useState(() => {
    const saved = localStorage.getItem('viagens_lucas');
    return saved ? JSON.parse(saved) : { Curitiba: false, Londrina: false, Maringá: false, Toledo: false };
  });
  const [config, setConfig] = useState(() => {
    const saved = localStorage.getItem('config_lucas');
    const parsed = saved ? JSON.parse(saved) : {};
    // Garante que novas chaves de configuração sempre existam no estado
    return { ...DEFAULT_SETTINGS, ...parsed };
  });
  const [profilePic, setProfilePic] = useState(() => localStorage.getItem('perfil_lucas') || null);
  
  // Estado do Simulador
  const [simSales, setSimSales] = useState(20);
  const [simStudents, setSimStudents] = useState({ Curitiba: 0, Londrina: 0, Maringá: 0, Toledo: 0 });
  const [simTrips, setSimTrips] = useState({ Curitiba: false, Londrina: false, Maringá: false, Toledo: false });

  // Estados de formulário
  const [searchTerm, setSearchTerm] = useState('');
  const [newSale, setNewSale] = useState({ 
    name: '', city: 'Curitiba', status: 'confirmado', price: 1699, needsAccommodation: false 
  });
  const [extraBonusForm, setExtraBonusForm] = useState({ label: '', value: 0 });

  // Estado de Edição (CRUD: Update)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<any>(null);

  // --- PERSISTÊNCIA ---
  useEffect(() => {
    localStorage.setItem('vendas_lucas', JSON.stringify(sales));
    localStorage.setItem('viagens_lucas', JSON.stringify(trips));
    localStorage.setItem('config_lucas', JSON.stringify(config));
    localStorage.setItem('perfil_lucas', profilePic || '');
  }, [sales, trips, config, profilePic]);

  // --- LÓGICA DE PROJEÇÃO DE RITMO ---
  const projections = useMemo(() => {
    const now = new Date();
    const dayOfMonth = now.getDate();
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    
    const confirmedCount = sales.filter((s: any) => s.status === 'confirmado').length;
    const rhythm = confirmedCount / (dayOfMonth || 1);
    const projectedCount = Math.round(rhythm * totalDays);
    
    const threshold = Number(config.commissionThreshold) || 0;
    const commValue = Number(config.commissionValue) || 0;
    const baseSalar = Number(config.baseSalary) || 0;

    const commCount = Math.max(0, projectedCount - threshold);
    const projectedComm = commCount * commValue;
    
    let projectedBonus = 0;
    if (projectedCount >= 35) projectedBonus = Number(config.bonusGeneral35) || 0;
    else if (projectedCount >= 25) projectedBonus = Number(config.bonusGeneral25) || 0;

    const projectedSalary = baseSalar + projectedComm + projectedBonus;

    const goalGap = (Number(config.monthlyGoal) || 0) - projectedCount;
    const goalStatus = projectedCount >= (Number(config.monthlyGoal) || 0) ? 'Batida' : 'Pendete';

    return {
      rhythm: rhythm.toFixed(2),
      projectedCount,
      projectedSalary,
      percentOfMonth: (dayOfMonth / totalDays) * 100,
      goalGap,
      goalStatus
    };
  }, [sales, config]);

  // --- LÓGICA DO SIMULADOR ---
  const simulationResult = useMemo(() => {
    const threshold = Number(config.commissionThreshold) || 10;
    const commValue = Number(config.commissionValue) || 150;
    const baseSal = Number(config.baseSalary) || 1600;

    // Lógica do Simulador: A partir da (Threshold + 1)ª venda
    const commCount = Math.max(0, simSales - threshold);
    const totalComm = commCount * commValue;
    
    let genBonus = 0;
    if (simSales >= 35) genBonus = Number(config.bonusGeneral35) || 0;
    else if (simSales >= 25) genBonus = Number(config.bonusGeneral25) || 0;

    const totalTrips = Object.values(simTrips).filter(v => v).length * (Number(config.tripValue) || 0);

    let studentsVal = 0;
    Object.entries(simStudents).forEach(([city, count]) => {
      const cityCount = Number(count) || 0;
      if (cityCount > 0) {
        let rate = Number(config.studentRateLow) || 0;
        if (cityCount >= 20) rate = Number(config.studentRateHigh) || 0;
        else if (cityCount >= 15) rate = Number(config.studentRateMedium) || 0;
        studentsVal += cityCount * rate;
      }
    });

    const grandTotal = baseSal + totalComm + genBonus + totalTrips + studentsVal;

    return {
      base: baseSal,
      commissionCount: commCount,
      commissionValue: totalComm,
      performance: genBonus,
      tripsValue: totalTrips,
      studentsValue: studentsVal,
      grandTotal
    };
  }, [simSales, simStudents, simTrips, config]);

  // --- LÓGICA DE CÁLCULOS ---
  const totals = useMemo(() => {
    const totalEntries = sales.length;
    const confirmedSales = sales.filter((s: any) => s.status === 'confirmado');
    const confirmedPresencial = confirmedSales.filter((s: any) => s.city !== 'EAD');
    const eadSales = confirmedSales.filter((s: any) => s.city === 'EAD');
    
    // REGRA CRÍTICA: Comissão somente a partir da 11ª venda CONFIRMADA
    // O usuário reforçou: somente a partir do 11º aluno adicionado (confirmado) soma 150
    const confirmedCount = confirmedSales.length;
    const commissionableSales = Math.max(0, confirmedCount - config.commissionThreshold);
    const totalCommission = commissionableSales * config.commissionValue;

    const eadBonus = eadSales.length >= 15 ? config.bonusEAD15 : 0;

    let generalBonus = 0;
    if (confirmedCount >= 35) generalBonus = config.bonusGeneral35;
    else if (confirmedCount >= 25) generalBonus = config.bonusGeneral25;

    const tripsTotal = Object.values(trips).filter(v => v).length * config.tripValue;

    // REGRA DE TAXA POR TURMA (CIDADE)
    // A taxa de aluno (100, 150, 200) se aplica individualmente por cidade.
    const cities = ['Curitiba', 'Londrina', 'Maringá', 'Toledo'];
    let studentsValue = 0;
    
    cities.forEach(city => {
      const cityConfirmed = confirmedPresencial.filter((s: any) => s.city === city).length;
      if (cityConfirmed > 0) {
        let cityRate = config.studentRateLow;
        if (cityConfirmed >= 20) cityRate = config.studentRateHigh;
        else if (cityConfirmed >= 15) cityRate = config.studentRateMedium;
        
        studentsValue += cityConfirmed * cityRate;
      }
    });

    const countConfirmedPresencial = confirmedPresencial.length;

    // Cálculo de Bônus Extras
    const extrasTotal = (config.extraBonuses || []).reduce((acc: number, b: any) => acc + (Number(b.value) || 0), 0);

    const grandTotal = config.baseSalary + totalCommission + eadBonus + generalBonus + tripsTotal + studentsValue + extrasTotal;

    const conversionRate = totalEntries > 0 ? (confirmedCount / totalEntries) * 100 : 0;
    const totalRevenue = confirmedSales.reduce((acc: number, s: any) => acc + (Number(s.price) || 0), 0);

    return {
      baseSalary: config.baseSalary,
      commissionCount: commissionableSales,
      commission: totalCommission,
      eadBonus,
      generalBonus,
      tripsTotal,
      studentsValue,
      extrasTotal,
      grandTotal,
      totalSalesCount: totalEntries,
      confirmedCount,
      confirmedPresencialCount: countConfirmedPresencial,
      eadCount: eadSales.length,
      revenue: totalRevenue,
      conversionRate
    };
  }, [sales, trips, config]);

  // --- FUNÇÕES CRUD & CONFIG ---
  const addExtraBonus = () => {
    if (!extraBonusForm.label || !extraBonusForm.value) return alert("Preencha o nome e o valor do bônus!");
    setConfig({
      ...config,
      extraBonuses: [...(config.extraBonuses || []), { ...extraBonusForm, id: Date.now() }]
    });
    setExtraBonusForm({ label: '', value: 0 });
  };

  const removeExtraBonus = (id: number) => {
    setConfig({
      ...config,
      extraBonuses: config.extraBonuses.filter((b: any) => b.id !== id)
    });
  };
  const addSale = () => {
    if (!newSale.name) return alert("Digite o nome do aluno!");
    const saleWithId = { 
      ...newSale, 
      id: Date.now(), 
      createdAt: new Date().toISOString() 
    };
    const updatedSales = [...sales, saleWithId];
    setSales(updatedSales);
    setNewSale({ 
      name: '', city: 'Curitiba', status: 'confirmado', price: 1699, needsAccommodation: false 
    });
  };

  const deleteSale = (id: number) => {
    const updatedSales = sales.filter((s: any) => s.id !== id);
    setSales(updatedSales);
  };

  const startEditing = (sale: any) => {
    setEditingId(sale.id);
    setEditFormData({ ...sale });
  };

  const saveEdit = () => {
    const updatedSales = sales.map((s: any) => s.id === editingId ? editFormData : s);
    setSales(updatedSales);
    setEditingId(null);
    setEditFormData(null);
  };

  const updateStatus = (id: number, status: string) => {
    const updatedSales = sales.map((s: any) => s.id === id ? { ...s, status } : s);
    setSales(updatedSales);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfilePic(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const exportCSV = () => {
    const headers = ["ID", "Nome", "Cidade", "Valor", "Status", "Hospedagem", "Data"];
    const rows = sales.map((s: any) => [
      s.id, s.name, s.city, s.price, s.status, s.needsAccommodation ? "SIM" : "NÃO",
      new Date(s.createdAt || s.id).toLocaleDateString()
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vendas_lucas_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const tabVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  return (
    <div id="app_root" className="min-h-screen bg-black text-white font-sans pb-24 selection:bg-yellow-400 selection:text-black">
      
      {/* SPLASH SCREEN PREMIUM */}
      <AnimatePresence>
        {!isAppReady && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-12 text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="relative"
            >
              <div className="w-48 h-48 rounded-full border-2 border-yellow-400 absolute inset-0 animate-ping opacity-20" />
              <div className="w-48 h-48 flex items-center justify-center relative z-10">
                <Target size={64} className="text-yellow-400" />
              </div>
            </motion.div>
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-8"
            >
              <h2 className="text-2xl font-black tracking-tighter text-yellow-400">OPERA FORMAÇÃO</h2>
              <p className="text-[10px] tracking-[0.4em] font-bold text-neutral-500 uppercase mt-2">Sistema de Gestão • Lucas Gonçalves</p>
            </motion.div>

            <div className="absolute bottom-12 w-32 h-1 bg-neutral-900 rounded-full overflow-hidden">
              <motion.div 
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 2, ease: "easeInOut" }}
                className="h-full bg-yellow-400"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER PREMIUM */}
      <header id="main_header" className="p-6 bg-neutral-900/50 backdrop-blur-md border-b border-yellow-400/20 sticky top-0 z-50 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tighter">LUCAS <span className="text-yellow-400 italic">GONÇALVES</span></h1>
          <div className="flex items-center gap-2 text-[10px] text-neutral-500 uppercase tracking-[0.2em] font-bold">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> Sistema de Gestão Ativo
          </div>
        </div>
        <label className="relative cursor-pointer group">
          <input type="file" id="profile_pic_input" className="hidden" onChange={handleFileUpload} accept="image/*" />
          <div className="w-14 h-14 rounded-2xl border-2 border-yellow-400 overflow-hidden bg-neutral-800 transition-transform active:scale-95 group-hover:brightness-125">
            {profilePic ? <img src={profilePic} className="w-full h-full object-cover" alt="Perfil" /> : <User className="p-3 text-yellow-400 w-full h-full" />}
            <div className="absolute bottom-0 right-0 bg-yellow-400 p-1 rounded-tl-lg">
              <Camera size={10} className="text-black" />
            </div>
          </div>
        </label>
      </header>

      <main id="main_content" className="p-4 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {/* ABA 1: RESUMO GERAL */}
          {activeTab === 'resumo' && (
            <motion.div key="resumo" variants={tabVariants} initial="initial" animate="animate" exit="exit" className="space-y-4">
              <div id="gestor_header" className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black tracking-[0.2em] text-yellow-400 uppercase">Opera Formação • Painel do Gestor</span>
              </div>
              <div id="hero_summary" className="bg-gradient-to-br from-yellow-400 to-yellow-500 p-8 rounded-[2.5rem] text-black shadow-[0_20px_50px_rgba(250,204,21,0.15)] relative overflow-hidden">
                <p className="text-xs font-black uppercase tracking-widest opacity-60">Total Líquido Previsto</p>
                <h2 className="text-4xl sm:text-5xl font-black mt-1">R$ {totals.grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
                
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <div className="bg-black/10 px-4 py-3 rounded-2xl backdrop-blur-sm border border-black/5">
                    <p className="text-[9px] uppercase font-bold opacity-60 flex items-center gap-1"><Target size={10} /> Meta do Mês</p>
                    <div className="flex justify-between items-end mt-1">
                      <p className="text-lg font-black">{totals.confirmedCount} <span className="text-[10px] opacity-40 font-medium">/ {config.monthlyGoal}</span></p>
                      <p className="text-[10px] font-black text-black/60 bg-white/20 px-1.5 rounded">{((totals.confirmedCount / (config.monthlyGoal || 1)) * 100).toFixed(0)}%</p>
                    </div>
                    <div className="h-1.5 bg-black/10 rounded-full mt-2 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (totals.confirmedCount / (config.monthlyGoal || 1)) * 100)}%` }}
                        className="h-full bg-black/40"
                      />
                    </div>
                  </div>
                  
                  <div className="bg-black/10 px-4 py-3 rounded-2xl backdrop-blur-sm border border-black/5">
                    <p className="text-[9px] uppercase font-bold opacity-60 flex items-center gap-1"><TrendingUp size={10} /> Meta do Ano</p>
                    <div className="flex justify-between items-end mt-1">
                      <p className="text-lg font-black">{totals.confirmedCount} <span className="text-[10px] opacity-40 font-medium">/ {config.yearlyGoal}</span></p>
                      <p className="text-[10px] font-black text-black/60 bg-white/20 px-1.5 rounded">{((totals.confirmedCount / (config.yearlyGoal || 1)) * 100).toFixed(1)}%</p>
                    </div>
                    <div className="h-1.5 bg-black/10 rounded-full mt-2 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (totals.confirmedCount / (config.yearlyGoal || 1)) * 100)}%` }}
                        className="h-full bg-black/40"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div id="stat_grid" className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Salário Base', val: totals.baseSalary, icon: DollarSign, sub: 'Fixo' },
                  { label: `Comissões (${totals.commissionCount})`, val: totals.commission, icon: CheckCircle2, sub: `A partir da ${config.commissionThreshold + 1}ª` },
                  { label: 'Bônus EAD', val: totals.eadBonus, icon: GraduationCap, sub: '15+ Alunos' },
                  { label: 'Bônus Performance', val: totals.generalBonus, icon: AlertCircle, sub: '25+ ou 35+' },
                  { label: 'Viagens', val: totals.tripsTotal, icon: MapPin, sub: 'Presencial' },
                  { label: 'Taxa Alunos', val: totals.studentsValue, icon: User, sub: 'Por Presença' },
                  { label: 'Bônus Extra', val: totals.extrasTotal, icon: Plus, sub: 'Adicionais' },
                ].map((item, i) => (
                  <div key={i} className="bg-neutral-900 border border-neutral-800 p-4 rounded-3xl">
                    <div className="flex justify-between items-start mb-2 text-neutral-500">
                      <item.icon size={16} />
                      <span className="text-[9px] font-black uppercase opacity-50">{item.sub}</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 font-bold uppercase">{item.label}</p>
                    <p className="text-lg font-bold text-yellow-400">R$ {item.val.toLocaleString('pt-BR')}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ABA 2.5: PROJEÇÃO & SIMULADOR */}
          {activeTab === 'projecao' && (
            <motion.div key="projecao" variants={tabVariants} initial="initial" animate="animate" exit="exit" className="space-y-6">
              
              {/* RITMO ATUAL */}
              <div className="bg-neutral-900 p-6 rounded-[2.5rem] border border-neutral-800 overflow-hidden relative">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase">Ritmo do Mês</span>
                    <h3 className="text-xl font-black mt-1">Previsão de Resultados</h3>
                  </div>
                  <TrendingUp className="text-yellow-400" size={24} />
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-black/40 p-4 rounded-3xl border border-white/5">
                    <p className="text-[9px] text-neutral-500 font-bold uppercase mb-1">Ritmo Diário</p>
                    <p className="text-2xl font-black text-white">{projections.rhythm} <span className="text-xs text-neutral-500 font-medium">aluno/dia</span></p>
                  </div>
                  <div className="bg-black/40 p-4 rounded-3xl border border-white/5">
                    <p className="text-[9px] text-neutral-500 font-bold uppercase mb-1">Fim do Mês (Est.)</p>
                    <p className="text-2xl font-black text-yellow-400">{projections.projectedCount} <span className="text-xs text-neutral-500 font-medium font-sans">Alunos</span></p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <p className="text-[10px] font-bold text-neutral-400 uppercase">Progresso do Mês</p>
                    <p className="text-[10px] font-black text-yellow-400">{projections.percentOfMonth.toFixed(1)}%</p>
                  </div>
                  <div className="h-3 bg-neutral-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${projections.percentOfMonth}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full bg-yellow-400"
                    />
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center">
                  <span className="text-xs font-black uppercase text-neutral-500">Salário Projetado (Ritmo)</span>
                  <span className="text-xl font-black text-green-400">R$ {projections.projectedSalary.toLocaleString('pt-BR')}</span>
                </div>

                <div className="mt-4 p-4 rounded-2xl bg-black/20 border border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${projections.goalStatus === 'Batida' ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Status da Meta</span>
                  </div>
                  <span className={`text-[10px] font-black underline uppercase ${projections.goalStatus === 'Batida' ? 'text-green-500' : 'text-red-500'}`}>
                    {projections.goalStatus === 'Batida' ? 'Meta Mensal Atingida!' : `Faltam ${projections.goalGap} para a Meta`}
                  </span>
                </div>
              </div>

              {/* SIMULADOR INTERATIVO */}
              <div className="bg-neutral-900 p-8 rounded-[2.5rem] border border-yellow-400/20 shadow-[0_0_50px_rgba(250,204,21,0.05)]">
                <div className="flex items-center gap-3 mb-8">
                  <div className="bg-yellow-400 p-2 rounded-xl text-black shadow-lg shadow-yellow-400/20">
                    <Target size={20} />
                  </div>
                  <h3 className="text-xl font-black tracking-tight">Simulador Salarial</h3>
                </div>

                <div className="space-y-8">
                  {/* Slider de Vendas Totais */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-neutral-400">
                      <span>Vendas Confirmadas</span>
                      <span className="text-yellow-400 text-lg">{simSales}</span>
                    </div>
                    <input 
                      type="range" min="0" max="60" step="1"
                      className="w-full accent-yellow-400 bg-neutral-800 h-2 rounded-full appearance-none outline-none"
                      value={simSales}
                      onChange={e => setSimSales(Number(e.target.value))}
                    />
                  </div>

                  {/* Simulador de Turmas */}
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Alunos por Cidade</p>
                    <div className="grid grid-cols-2 gap-3">
                      {['Curitiba', 'Londrina', 'Maringá', 'Toledo'].map(city => (
                        <div key={city} className="bg-black/30 p-3 rounded-2xl border border-white/5">
                          <p className="text-[9px] font-bold text-neutral-500 uppercase mb-2">{city}</p>
                          <div className="flex items-center gap-3">
                            <input 
                              type="number"
                              className="w-full bg-neutral-900 border border-neutral-800 p-2 rounded-xl text-center text-sm font-bold text-white outline-none focus:border-yellow-400"
                              value={(simStudents as any)[city]}
                              onChange={e => setSimStudents({...simStudents, [city]: Math.max(0, Number(e.target.value))})}
                            />
                            <button 
                              onClick={() => setSimTrips({...simTrips, [city]: !(simTrips as any)[city]})}
                              className={`p-2 rounded-xl transition-all ${ (simTrips as any)[city] ? 'bg-yellow-400 text-black' : 'bg-neutral-800 text-neutral-500'}`}
                            >
                              <MapPin size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Resultado da Simulação */}
                  <div className="bg-yellow-400 p-6 rounded-[2rem] text-black">
                    <div className="flex justify-between items-center opacity-60 mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest">Ganhos Simulados</span>
                      <PieChart size={16} />
                    </div>
                    <motion.p 
                      key={simulationResult.grandTotal}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-3xl font-black"
                    >
                      R$ {simulationResult.grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </motion.p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ABA 2: LISTA DE VENDAS (CRUD COMPLETO) */}
          {activeTab === 'vendas' && (
            <motion.div key="vendas" variants={tabVariants} initial="initial" animate="animate" exit="exit" className="space-y-4">
              
              {/* FORMULÁRIO DE EDIÇÃO OU ADIÇÃO */}
              <div className="bg-neutral-900 p-6 rounded-[2rem] border border-neutral-800 overflow-hidden relative">
                {editingId && <div className="absolute top-4 right-6 text-yellow-400 animate-pulse text-[10px] font-black uppercase">MODO EDIÇÃO</div>}
                <h3 className="text-lg font-black mb-4">{editingId ? 'Editar Aluno' : 'Cadastrar Novo Aluno'}</h3>
                <div className="space-y-3">
                  <input 
                    className="w-full bg-black border border-neutral-800 p-4 rounded-2xl focus:border-yellow-400 outline-none transition-all"
                    placeholder="Nome do Aluno"
                    value={editingId ? editFormData.name : newSale.name}
                    onChange={e => editingId ? setEditFormData({...editFormData, name: e.target.value}) : setNewSale({...newSale, name: e.target.value})}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
                      <input 
                        type="number"
                        className="w-full bg-black border border-neutral-800 p-4 pl-10 rounded-2xl outline-none focus:border-yellow-400"
                        placeholder="Valor"
                        value={editingId ? editFormData.price : newSale.price}
                        onChange={e => editingId ? setEditFormData({...editFormData, price: Number(e.target.value)}) : setNewSale({...newSale, price: Number(e.target.value)})}
                      />
                    </div>
                    <select 
                      className="bg-black border border-neutral-800 p-4 rounded-2xl outline-none text-white"
                      value={editingId ? editFormData.city : newSale.city}
                      onChange={e => editingId ? setEditFormData({...editFormData, city: e.target.value}) : setNewSale({...newSale, city: e.target.value})}
                    >
                      {['Curitiba', 'Londrina', 'Maringá', 'Toledo', 'EAD'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center justify-between bg-black border border-neutral-800 p-4 rounded-2xl">
                    <span className="text-xs font-bold uppercase text-neutral-400 flex items-center gap-2">
                      <BedDouble size={16} /> Hospedagem?
                    </span>
                    <button 
                      onClick={() => editingId ? setEditFormData({...editFormData, needsAccommodation: !editFormData.needsAccommodation}) : setNewSale({...newSale, needsAccommodation: !newSale.needsAccommodation})}
                      className={`px-4 py-1 rounded-lg text-[10px] font-black tracking-widest ${ (editingId ? editFormData.needsAccommodation : newSale.needsAccommodation) ? 'bg-yellow-400 text-black' : 'bg-neutral-800 text-neutral-500'}`}
                    >
                      {(editingId ? editFormData.needsAccommodation : newSale.needsAccommodation) ? "SIM" : "NÃO"}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={editingId ? saveEdit : addSale} className="flex-1 bg-yellow-400 text-black font-black p-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-95 transition-transform">
                      {editingId ? <CheckCircle2 size={20} /> : <Plus size={20} />} 
                      {editingId ? 'SALVAR ALTERAÇÕES' : 'ADICIONAR ALUNO'}
                    </button>
                    {editingId && (
                      <button onClick={() => {setEditingId(null); setEditFormData(null);}} className="bg-red-500/20 text-red-500 p-4 rounded-2xl border border-red-500/20">
                        <X size={20} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" size={18} />
                  <input 
                    className="w-full bg-neutral-900 border border-neutral-800 p-4 pl-12 rounded-2xl outline-none focus:border-yellow-400"
                    placeholder="Buscar aluno..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                </div>
                <button onClick={exportCSV} className="bg-neutral-900 border border-neutral-800 px-4 rounded-2xl text-yellow-400"><FileDown size={20} /></button>
              </div>

              <div className="space-y-2">
                {sales.filter((s: any) => s.name.toLowerCase().includes(searchTerm.toLowerCase())).reverse().map((sale: any) => (
                  <div key={sale.id} className={`bg-neutral-900 p-4 rounded-2xl border ${editingId === sale.id ? 'border-yellow-400 scale-[1.02]' : 'border-neutral-800'} flex justify-between items-center transition-all`}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm uppercase">{sale.name}</h4>
                        {sale.needsAccommodation && <BedDouble size={12} className="text-cyan-400" />}
                      </div>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] bg-black px-2 py-0.5 rounded text-neutral-400 border border-neutral-800">{sale.city}</span>
                        <span className="text-[10px] bg-black px-2 py-0.5 rounded text-yellow-400 border border-neutral-800 font-bold">R$ {sale.price}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${sale.status === 'confirmado' ? 'bg-green-500/10 text-green-500' : sale.status === 'desistente' ? 'bg-red-500/10 text-red-500' : 'bg-neutral-700 text-neutral-400'}`}>
                          {sale.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="flex gap-1">
                        <button onClick={() => updateStatus(sale.id, 'desistente')} className="p-2 bg-neutral-800 rounded-xl text-red-500" title="Desistente"><RefreshCcw size={14} /></button>
                        <button onClick={() => updateStatus(sale.id, sale.status === 'confirmado' ? 'não confirmado' : 'confirmado')} className="p-2 bg-neutral-800 rounded-xl text-green-500" title="Confirmar"><CheckCircle2 size={14} /></button>
                        <button onClick={() => startEditing(sale)} className="p-2 bg-neutral-800 rounded-xl text-yellow-400" title="Editar"><Pencil size={14} /></button>
                      </div>
                      <button 
                        onClick={() => deleteSale(sale.id)} 
                        className="ml-2 px-3 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-[10px] font-black uppercase hover:bg-red-500 hover:text-white transition-all whitespace-nowrap"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ))}
                {sales.length === 0 && (
                  <div className="text-center p-12 bg-neutral-900/50 rounded-[2rem] border border-dashed border-neutral-800 text-neutral-600">
                    <List size={40} className="mx-auto mb-2 opacity-20" />
                    <p className="text-xs uppercase font-bold">Nenhum aluno cadastrado</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ABA 3: TURMAS (CONTROLLER POR CIDADE) */}
          {activeTab === 'turmas' && (
            <motion.div key="turmas" variants={tabVariants} initial="initial" animate="animate" exit="exit" className="grid grid-cols-1 gap-4">
              {['Curitiba', 'Londrina', 'Maringá', 'Toledo', 'EAD'].map(city => {
                const citySalesTotal = sales.filter((s: any) => s.city === city);
                const citySalesConfirmed = citySalesTotal.filter((s: any) => s.status === 'confirmado');
                const citySalesDesistente = citySalesTotal.filter((s: any) => s.status === 'desistente');
                
                return (
                  <div key={city} className="bg-neutral-900 rounded-[2rem] overflow-hidden border border-neutral-800">
                    <div className="p-6 bg-neutral-800/50 flex justify-between items-center border-b border-white/5">
                      <h3 className="text-xl font-black uppercase tracking-tighter">{city}</h3>
                      <div className="flex gap-4">
                        <div className="text-center">
                          <p className="text-xl font-black text-white">{citySalesTotal.length}</p>
                          <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">Inscritos</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-black text-yellow-400">{citySalesConfirmed.length}</p>
                          <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">Confirmados</p>
                        </div>
                      </div>
                    </div>
                    {citySalesDesistente.length > 0 && (
                      <div className="px-6 py-2 bg-red-500/5 text-[9px] font-bold text-red-500/60 uppercase tracking-widest">
                        {citySalesDesistente.length} Desistentes registrados
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}

          {/* ABA 4: CONFIGURAÇÕES (GESTO DE VALORES) */}
          {activeTab === 'config' && (
            <motion.div key="config" variants={tabVariants} initial="initial" animate="animate" exit="exit" className="space-y-4">
              
              <div className="bg-neutral-900 p-6 rounded-[2rem] border border-neutral-800">
                <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2 text-yellow-400">
                  <Target size={18} /> Metas de Vendas
                </h3>
                <div className="space-y-4">
                  {[
                    { key: 'monthlyGoal', label: 'Meta do Mês (Alunos)', icon: Target },
                    { key: 'yearlyGoal', label: 'Meta do Ano (Alunos)', icon: TrendingUp },
                  ].map(field => (
                    <div key={field.key} className="flex justify-between items-center bg-black/30 p-3 rounded-2xl border border-white/5">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-2">
                        <field.icon size={12} className="text-neutral-500" /> {field.label}
                      </label>
                      <input 
                        type="number"
                        className="bg-neutral-900 border border-neutral-800 p-2 rounded-xl w-24 text-right text-yellow-400 font-bold outline-none focus:border-yellow-400"
                        value={(config as any)[field.key]}
                        onChange={e => setConfig({...config, [field.key]: Number(e.target.value)})}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-900 p-6 rounded-[2rem] border border-neutral-800">
                <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2 text-yellow-400">
                  <DollarSign size={18} /> Valores Base & Comissões
                </h3>
                <div className="space-y-4">
                  {[
                    { key: 'baseSalary', label: 'Salário Base', icon: DollarSign },
                    { key: 'commissionValue', label: 'Valor p/ Comissão (R$)', icon: CheckCircle2 },
                    { key: 'commissionThreshold', label: 'Qtd. de Alunos SEM comissão (Ex: 10)', icon: List },
                    { key: 'tripValue', label: 'Valor p/ Viagem', icon: MapPin },
                  ].map(field => (
                    <div key={field.key} className="flex justify-between items-center bg-black/30 p-3 rounded-2xl border border-white/5">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-2">
                        <field.icon size={12} className="text-neutral-500" /> {field.label}
                      </label>
                      <input 
                        type="number"
                        className="bg-neutral-900 border border-neutral-800 p-2 rounded-xl w-24 text-right text-yellow-400 font-bold outline-none focus:border-yellow-400"
                        value={(config as any)[field.key]}
                        onChange={e => setConfig({...config, [field.key]: Number(e.target.value)})}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-900 p-6 rounded-[2rem] border border-neutral-800">
                <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2 text-yellow-400">
                  <LayoutGrid size={18} /> Bônus de Performance & Taxas
                </h3>
                <div className="space-y-4">
                  {[
                    { key: 'bonusEAD15', label: 'Bônus 15+ EAD', icon: GraduationCap },
                    { key: 'bonusGeneral25', label: 'Bônus 25+ Geral', icon: AlertCircle },
                    { key: 'bonusGeneral35', label: 'Bônus 35+ Geral', icon: AlertCircle },
                    { key: 'studentRateLow', label: 'Taxa Aluno (<15)', icon: User },
                    { key: 'studentRateMedium', label: 'Taxa Aluno (15-19)', icon: User },
                    { key: 'studentRateHigh', label: 'Taxa Aluno (20+)', icon: User },
                  ].map(field => (
                    <div key={field.key} className="flex justify-between items-center bg-black/30 p-3 rounded-2xl border border-white/5">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-2">
                        <field.icon size={12} className="text-neutral-500" /> {field.label}
                      </label>
                      <input 
                        type="number"
                        className="bg-neutral-900 border border-neutral-800 p-2 rounded-xl w-24 text-right text-green-400 font-bold outline-none focus:border-yellow-400"
                        value={(config as any)[field.key]}
                        onChange={e => setConfig({...config, [field.key]: Number(e.target.value)})}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-900 p-6 rounded-[2rem] border border-neutral-800 border-dashed border-yellow-400/30">
                <h3 className="text-sm font-black uppercase mb-4 flex items-center gap-2 text-yellow-400">
                  <Plus size={18} /> Bônus Adicionais Personalizados
                </h3>
                <div className="flex gap-2 mb-4">
                  <input 
                    className="flex-1 bg-black border border-neutral-800 p-3 rounded-xl text-xs outline-none focus:border-yellow-400"
                    placeholder="Nome do bônus (Ex: Meta Batida)"
                    value={extraBonusForm.label}
                    onChange={e => setExtraBonusForm({...extraBonusForm, label: e.target.value})}
                  />
                  <input 
                    type="number"
                    className="w-24 bg-black border border-neutral-800 p-3 rounded-xl text-xs outline-none focus:border-yellow-400"
                    placeholder="Valor R$"
                    value={extraBonusForm.value || ''}
                    onChange={e => setExtraBonusForm({...extraBonusForm, value: Number(e.target.value)})}
                  />
                  <button onClick={addExtraBonus} className="bg-yellow-400 text-black px-4 rounded-xl font-black"><Plus size={20} /></button>
                </div>
                <div className="space-y-2">
                  {(config.extraBonuses || []).map((bonus: any) => (
                    <div key={bonus.id} className="flex justify-between items-center bg-yellow-400/5 p-3 rounded-xl border border-yellow-400/10">
                      <div>
                        <p className="text-[10px] font-black text-yellow-400 uppercase">{bonus.label}</p>
                        <p className="text-sm font-black">R$ {bonus.value.toLocaleString('pt-BR')}</p>
                      </div>
                      <button onClick={() => removeExtraBonus(bonus.id)} className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-900 shadow-2xl p-6 rounded-[2rem] border border-neutral-800 text-center mb-8">
                <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest mb-2">Segurança dos Dados</p>
                <p className="text-[10px] text-neutral-400 font-medium">As configurações são salvas automaticamente no seu navegador.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav id="bottom_nav" className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-neutral-900/80 backdrop-blur-xl border border-white/10 p-2 rounded-[2.5rem] flex justify-between shadow-2xl z-50">
        {[
          { id: 'resumo', icon: LayoutGrid, label: 'Resumo' },
          { id: 'vendas', icon: List, label: 'Vendas' },
          { id: 'projecao', icon: TrendingUp, label: 'Projeção' },
          { id: 'turmas', icon: GraduationCap, label: 'Turmas' },
          { id: 'config', icon: Settings, label: 'Ajustes' },
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center py-3 px-6 rounded-full transition-all ${activeTab === item.id ? 'bg-yellow-400 text-black scale-110 shadow-lg' : 'text-neutral-500'}`}
          >
            <item.icon size={20} strokeWidth={activeTab === item.id ? 3 : 2} />
            <span className={`text-[8px] font-black uppercase mt-1 ${activeTab === item.id ? 'block' : 'hidden'}`}>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
