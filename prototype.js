import React, { useState, useMemo, useEffect } from 'react';
import { 
  Package, 
  Scissors, 
  TrendingUp, 
  DollarSign, 
  Truck, 
  Plus, 
  Search, 
  LayoutDashboard, 
  Wallet, 
  ShoppingBag,
  ExternalLink,
  Trash2,
  Scale, 
  Users,
  PieChart,
  RefreshCcw,
  Calendar,
  History as HistoryIcon,
  CheckCircle, 
  ArrowDownLeft,
  ArrowUpRight,
  Pencil, 
  CreditCard,
  Info, 
  X,
  Percent,
  Coins // Icono para origen del dinero
} from 'lucide-react';

// --- Componentes UI Básicos ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl border border-gray-200 shadow-[0_2px_4px_rgba(0,0,0,0.02)] ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, color = "gray", className = "" }) => {
  const colors = {
    gray: "bg-gray-100 text-gray-700 border-gray-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    red: "bg-red-50 text-red-700 border-red-100",
    black: "bg-gray-900 text-white border-gray-900",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${colors[color] || colors.gray} ${className}`}>
      {children}
    </span>
  );
};

const Button = ({ children, onClick, variant = "primary", className = "", icon: Icon, size = "md", disabled = false }) => {
  const baseStyle = "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
    lg: "px-4 py-2 text-base"
  };
  
  const variants = {
    primary: "bg-black text-white hover:bg-gray-800 shadow-sm",
    secondary: "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100",
    success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
  };

  return (
    <button onClick={onClick} disabled={disabled} className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${className}`}>
      {Icon && <Icon size={size === 'sm' ? 14 : 16} className={children ? "mr-1.5" : ""} />}
      {children}
    </button>
  );
};

// --- Datos Iniciales ---

const INITIAL_INVENTORY = [
  { 
    id: 1, 
    name: "Haltane", 
    brand: "Parfums de Marly", 
    baseCost: 1217, 
    paidFromCash: 0, 
    extraCosts: [], 
    price: 2100, 
    status: "sold", 
    type: "whole", 
    capacity: 125, 
    remaining: 0, 
    tracking: "",
    investor: "Sebas",
    profitSplit: { owner: 100, investor: 0 }
  },
  { 
    id: 2, 
    name: "Pegasus", 
    brand: "Parfums de Marly", 
    baseCost: 1217, 
    paidFromCash: 0,
    extraCosts: [{id: 101, desc: "Envío USA", amount: 50, paidBy: "Sebas"}], 
    price: 2300, 
    status: "sold", 
    type: "whole", 
    capacity: 125, 
    remaining: 0, 
    tracking: "",
    investor: "Juan", 
    profitSplit: { owner: 70, investor: 30 }
  },
  { 
    id: 3, 
    name: "Oud For Greatness", 
    brand: "Initio", 
    baseCost: 1217, 
    paidFromCash: 0,
    extraCosts: [], 
    price: 0, 
    status: "stock", 
    type: "whole", 
    capacity: 90, 
    remaining: 90, 
    tracking: "",
    investor: "Sebas",
    profitSplit: { owner: 100, investor: 0 }
  },
  { 
    id: 6, 
    name: "Imagination", 
    brand: "Louis Vuitton", 
    baseCost: 4411, 
    paidFromCash: 0,
    extraCosts: [{id: 102, desc: "Courier Bolivia", amount: 120, paidBy: "Sebas"}],
    price: 0, 
    status: "transit", 
    type: "whole", 
    capacity: 100, 
    remaining: 100, 
    tracking: "https://www.ups.com/track?tracknum=1Z1280B40320028613&loc=es_BO&requester=QUIC/trackdetails",
    investor: "Sebas",
    profitSplit: { owner: 100, investor: 0 }
  },
  { 
    id: 7, 
    name: "Santal 33", 
    brand: "Le Labo", 
    baseCost: 1800, 
    paidFromCash: 0,
    extraCosts: [],
    price: 0, 
    status: "transit", 
    type: "whole", 
    capacity: 100, 
    remaining: 100, 
    tracking: "",
    investor: "Carlos",
    profitSplit: { owner: 50, investor: 50 }
  },
];

const INITIAL_SALES = [
  { id: 101, itemId: 1, itemName: "Haltane", date: "2024-01-20", type: "whole", price: 2100, cost: 1217, profit: 883, investor: "Sebas", split: { ownerBs: 883, investorBs: 0 } },
  { id: 102, itemId: 2, itemName: "Pegasus", date: "2024-02-05", type: "whole", price: 2300, cost: 1267, profit: 1033, investor: "Juan", split: { ownerBs: 723.1, investorBs: 309.9 } },
];

const INITIAL_EXPENSES = [
  { id: 1, desc: "Packaging General (Cajas negras)", amount: 200, category: "operational", date: "2024-01-20" },
  { id: 2, desc: "Almuerzo reunión cliente", amount: 85, category: "personal", date: "2024-02-02" },
];

const INITIAL_PAYMENTS = [
  { id: 1, investor: "Juan", amount: 500, date: "2024-02-10", note: "Pago parcial Pegasus" }
];

// --- Aplicación Principal ---

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [salesHistory, setSalesHistory] = useState(INITIAL_SALES);
  const [investorPayments, setInvestorPayments] = useState(INITIAL_PAYMENTS);
  
  // Modales
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showProductCostsModal, setShowProductCostsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  // Estados de Desglose
  const [showCashBreakdown, setShowCashBreakdown] = useState(false);
  const [showProfitBreakdown, setShowProfitBreakdown] = useState(false);
  const [showInvestedBreakdown, setShowInvestedBreakdown] = useState(false); // NUEVO
  
  // Estados de formularios
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedInvestor, setSelectedInvestor] = useState(null);

  const [newItem, setNewItem] = useState({ 
    id: null, name: "", brand: "", baseCost: "", capacity: 100, remaining: 100, tracking: "", isUsed: false,
    investor: "Sebas", splitOwner: 70, splitInvestor: 30,
    fundingSource: "pocket", paidFromCash: 0 
  });
  
  const [saleDetails, setSaleDetails] = useState({ 
    price: "", type: "whole", decantSize: 5, grossProfit: 0,
    ownerPercent: 100, investorPercent: 0, ownerAmount: 0, investorAmount: 0,
    minPrice: 0, marginPercent: 0
  });

  const [newExpense, setNewExpense] = useState({ desc: "", amount: "", category: "operational" });
  const [newProductCost, setNewProductCost] = useState({ desc: "", amount: "", paidBy: "Sebas" });
  const [adjustDetails, setAdjustDetails] = useState({ actualRemaining: "", reason: "personal" });
  const [newPayment, setNewPayment] = useState({ amount: "", note: "" });

  // --- Lógica de Venta Avanzada ---

  useEffect(() => {
    if (!selectedItem) return;
    
    // Calcular Costo Total del Item
    const totalItemCost = selectedItem.baseCost + (selectedItem.extraCosts?.reduce((a,b)=>a+b.amount,0) || 0);
    
    let costForThisSale = 0;
    if (saleDetails.type === 'whole') {
      costForThisSale = totalItemCost; 
    } else {
      costForThisSale = (totalItemCost / selectedItem.capacity) * saleDetails.decantSize;
    }

    const minPrice = costForThisSale;
    const priceVal = Number(saleDetails.price) || 0;
    const estimatedProfit = Math.max(0, priceVal - costForThisSale);
    const marginPercent = priceVal > 0 ? (estimatedProfit / priceVal) * 100 : 0;
    
    setSaleDetails(prev => {
      const ownerPct = selectedItem.profitSplit ? selectedItem.profitSplit.owner / 100 : 1;
      return {
        ...prev,
        minPrice: minPrice,
        marginPercent: marginPercent,
        grossProfit: estimatedProfit,
        ownerPercent: selectedItem.profitSplit ? selectedItem.profitSplit.owner : 100,
        investorPercent: selectedItem.profitSplit ? selectedItem.profitSplit.investor : 0,
        ownerAmount: Number((estimatedProfit * ownerPct).toFixed(2)),
        investorAmount: Number((estimatedProfit * (1 - ownerPct)).toFixed(2))
      };
    });
  }, [saleDetails.price, saleDetails.type, saleDetails.decantSize, selectedItem]);

  const handleOwnerAmountChange = (val) => {
    const amount = Number(val);
    const profit = saleDetails.grossProfit;
    if (profit === 0) return;
    const investorAmt = Math.max(0, profit - amount);
    const ownerPct = (amount / profit) * 100;
    setSaleDetails(prev => ({ ...prev, ownerAmount: amount, investorAmount: Number(investorAmt.toFixed(2)), ownerPercent: Number(ownerPct.toFixed(1)), investorPercent: Number((100 - ownerPct).toFixed(1)) }));
  };

  const handleOwnerPercentChange = (val) => {
    const pct = Number(val);
    const profit = saleDetails.grossProfit;
    setSaleDetails(prev => ({ ...prev, ownerPercent: pct, investorPercent: 100 - pct, ownerAmount: Number((profit * (pct / 100)).toFixed(2)), investorAmount: Number((profit * ((100 - pct) / 100)).toFixed(2)) }));
  };

  // --- Cálculos Financieros Globales ---
  const stats = useMemo(() => {
    let sebasNetProfit = 0;
    let globalNetProfit = 0; 
    let totalSales = 0;
    let activeStockValue = 0;
    // Variables para desglose de Inversión Activa
    let sebasInvestedActive = 0;
    let othersInvestedActive = 0;

    let operationalExpenses = 0;
    let personalExpenses = 0;
    let totalPaidToInvestors = 0;
    let totalAdvancedBySebas = 0; 
    let totalInventoryPaidFromCash = 0; 
    
    const investorsMap = {}; 

    // 1. Stock (Inversión Activa)
    inventory.forEach(item => {
      const extraCosts = item.extraCosts || [];
      const totalItemCost = item.baseCost + extraCosts.reduce((sum, c) => sum + c.amount, 0);
      const percentRemaining = item.capacity > 0 ? (item.remaining / item.capacity) : 0;
      
      if (item.paidFromCash) {
        totalInventoryPaidFromCash += item.paidFromCash;
      }

      extraCosts.forEach(cost => { if (cost.paidBy === 'Sebas') totalAdvancedBySebas += cost.amount; });

      if (item.status !== 'sold') {
        const currentItemValue = totalItemCost * percentRemaining;
        activeStockValue += currentItemValue;
        
        // Desglose de Inversión Activa (Tu vs Otros)
        if (item.investor === 'Sebas') {
          sebasInvestedActive += currentItemValue;
        } else {
          othersInvestedActive += currentItemValue;
        }

        if (item.investor && item.investor !== 'Sebas') {
          if (!investorsMap[item.investor]) investorsMap[item.investor] = { capital: 0, profit: 0, paid: 0 };
          investorsMap[item.investor].capital += currentItemValue; 
        }
      }
    });

    // 2. Ventas
    salesHistory.forEach(sale => {
      totalSales += sale.price;
      sebasNetProfit += sale.split ? sale.split.ownerBs : 0;
      globalNetProfit += sale.profit; 

      if (sale.investor && sale.investor !== 'Sebas') {
        if (!investorsMap[sale.investor]) investorsMap[sale.investor] = { capital: 0, profit: 0, paid: 0 };
        investorsMap[sale.investor].profit += sale.split ? sale.split.investorBs : 0;
        investorsMap[sale.investor].capital += sale.cost; 
      }
    });

    // 3. Pagos & Gastos
    investorPayments.forEach(pay => {
      totalPaidToInvestors += pay.amount;
      if (pay.investor && pay.investor !== 'Sebas') {
        if (!investorsMap[pay.investor]) investorsMap[pay.investor] = { capital: 0, profit: 0, paid: 0 };
        investorsMap[pay.investor].paid += pay.amount;
      }
    });

    expenses.forEach(exp => {
      if (exp.category === 'operational') operationalExpenses += exp.amount;
      if (exp.category === 'personal') personalExpenses += exp.amount;
    });

    const cashOnHand = totalSales - operationalExpenses - personalExpenses - totalPaidToInvestors - totalAdvancedBySebas - totalInventoryPaidFromCash; 
    
    let totalDebt = 0;
    const investorsList = Object.keys(investorsMap).map(name => {
      const data = investorsMap[name];
      const owed = (data.capital + data.profit) - data.paid;
      totalDebt += owed;
      return { name, totalOwed: owed, ...data };
    });

    const sebasCash = cashOnHand - totalDebt;
    const finalSebasNetProfit = sebasNetProfit - operationalExpenses;
    const finalGlobalNetProfit = globalNetProfit - operationalExpenses; 
    const globalMarginPercent = totalSales > 0 ? (finalGlobalNetProfit / totalSales) * 100 : 0;

    return { 
      totalSales, 
      sebasNetProfit: finalSebasNetProfit, 
      globalNetProfit: finalGlobalNetProfit,
      globalMarginPercent,
      operationalExpenses, 
      personalExpenses, 
      activeStockValue,
      sebasInvestedActive, // Nuevo
      othersInvestedActive, // Nuevo
      investorsList,
      totalDebt,
      cashOnHand,
      sebasCash, 
      totalAdvancedBySebas,
      totalInventoryPaidFromCash
    };
  }, [inventory, expenses, salesHistory, investorPayments]);

  // --- Actions ---
  const openAddModal = () => { 
    setIsEditing(false); 
    setNewItem({ 
      id: null, name: "", brand: "", baseCost: "", capacity: 100, remaining: 100, tracking: "", isUsed: false, 
      investor: "Sebas", splitOwner: 70, splitInvestor: 30,
      fundingSource: "pocket", paidFromCash: 0 
    }); 
    setShowAddModal(true); 
  };
  
  const openEditModal = (item) => { 
    setIsEditing(true); 
    setNewItem({ 
      id: item.id, name: item.name, brand: item.brand, baseCost: item.baseCost, capacity: item.capacity, 
      remaining: item.remaining, tracking: item.tracking || "", isUsed: false, 
      investor: item.investor, splitOwner: item.profitSplit?.owner || 70, splitInvestor: item.profitSplit?.investor || 30,
      fundingSource: item.paidFromCash > 0 ? (item.paidFromCash >= item.baseCost ? "cash" : "mixed") : "pocket",
      paidFromCash: item.paidFromCash || 0
    }); 
    setShowAddModal(true); 
  };
  
  const handleSaveItem = () => {
    const newItemData = { 
      ...newItem, 
      baseCost: Number(newItem.baseCost), 
      capacity: Number(newItem.capacity),
      paidFromCash: newItem.fundingSource === 'cash' ? Number(newItem.baseCost) : 
                    newItem.fundingSource === 'mixed' ? Number(newItem.paidFromCash) : 0
    };

    if (isEditing) {
      const updatedInventory = inventory.map(item => item.id === newItem.id ? { ...item, ...newItemData, profitSplit: newItem.investor !== "Sebas" ? { owner: Number(newItem.splitOwner), investor: Number(newItem.splitInvestor) } : { owner: 100, investor: 0 } } : item);
      setInventory(updatedInventory);
    } else {
      const item = { id: Date.now(), ...newItemData, extraCosts: [], price: 0, status: "transit", type: "whole", remaining: newItem.isUsed ? Number(newItem.remaining) : Number(newItem.capacity), profitSplit: newItem.investor !== "Sebas" ? { owner: Number(newItem.splitOwner), investor: Number(newItem.splitInvestor) } : { owner: 100, investor: 0 } };
      setInventory([...inventory, item]);
    }
    setShowAddModal(false);
  };

  const handleReceiveItem = (itemId) => { 
    const updatedInventory = inventory.map(item => item.id === itemId ? { ...item, status: 'stock' } : item); 
    setInventory(updatedInventory);
    const item = updatedInventory.find(i => i.id === itemId);
    if (item) { setSelectedItem(item); setShowProductCostsModal(true); }
  };

  const handleAddProductCost = () => { if (!newProductCost.desc || !newProductCost.amount) return; const updatedInventory = inventory.map(item => item.id === selectedItem.id ? {...item, extraCosts: [...item.extraCosts, { id: Date.now(), desc: newProductCost.desc, amount: Number(newProductCost.amount), paidBy: newProductCost.paidBy }]} : item); setInventory(updatedInventory); setSelectedItem(updatedInventory.find(i => i.id === selectedItem.id)); setNewProductCost({ desc: "", amount: "", paidBy: "Sebas" }); };
  const deleteProductCost = (costId) => { const updatedInventory = inventory.map(item => item.id === selectedItem.id ? {...item, extraCosts: item.extraCosts.filter(c => c.id !== costId)} : item); setInventory(updatedInventory); setSelectedItem(updatedInventory.find(i => i.id === selectedItem.id)); };
  const handleAddExpense = () => { const expense = { id: Date.now(), ...newExpense, amount: Number(newExpense.amount), date: new Date().toISOString().split('T')[0] }; setExpenses([...expenses, expense]); setShowExpenseModal(false); setNewExpense({ desc: "", amount: "", category: "operational" }); };
  const handleRegisterPayment = () => { if (!newPayment.amount || !selectedInvestor) return; const payment = { id: Date.now(), investor: selectedInvestor.name, amount: Number(newPayment.amount), date: new Date().toISOString().split('T')[0], note: newPayment.note }; setInvestorPayments([...investorPayments, payment]); setShowPaymentModal(false); setNewPayment({ amount: "", note: "" }); setSelectedInvestor(null); };
  const initSale = (item) => { setSelectedItem(item); setSaleDetails({ price: "", type: "whole", decantSize: 5, grossProfit: 0, ownerPercent: item.profitSplit ? item.profitSplit.owner : 100, investorPercent: item.profitSplit ? item.profitSplit.investor : 0, ownerAmount: 0, investorAmount: 0, minPrice: 0, marginPercent: 0 }); setShowSaleModal(true); };
  
  const confirmSale = () => { 
    if (!saleDetails.price) return; 
    const totalItemCost = selectedItem.baseCost + (selectedItem.extraCosts?.reduce((a,b)=>a+b.amount,0) || 0); 
    let costSold = 0; 
    if (saleDetails.type === 'whole') costSold = totalItemCost; 
    else costSold = (totalItemCost / selectedItem.capacity) * saleDetails.decantSize; 
    
    const newSale = { id: Date.now(), itemId: selectedItem.id, itemName: selectedItem.name, date: new Date().toISOString().split('T')[0], type: saleDetails.type, decantSize: saleDetails.type === 'decant' ? saleDetails.decantSize : null, price: Number(saleDetails.price), cost: costSold, profit: saleDetails.grossProfit, investor: selectedItem.investor, split: { ownerBs: Number(saleDetails.ownerAmount), investorBs: Number(saleDetails.investorAmount) } }; 
    setSalesHistory([...salesHistory, newSale]); 
    const updatedInventory = inventory.map(item => { if (item.id === selectedItem.id) { if (saleDetails.type === 'whole') return { ...item, status: 'sold', price: Number(saleDetails.price), remaining: 0 }; else { const newRemaining = item.remaining - Number(saleDetails.decantSize); return { ...item, status: newRemaining <= 0 ? 'sold' : 'stock', remaining: Math.max(0, newRemaining) }; } } return item; }); 
    setInventory(updatedInventory); 
    setShowSaleModal(false); 
  };
  
  const confirmAdjustment = () => { const actual = Number(adjustDetails.actualRemaining); const diff = selectedItem.remaining - actual; const updatedInventory = inventory.map(item => item.id === selectedItem.id ? { ...item, remaining: actual } : item); setInventory(updatedInventory); if (diff > 0) { const totalCost = selectedItem.baseCost + (selectedItem.extraCosts?.reduce((a,b)=>a+b.amount,0) || 0); const costPerMl = totalCost / selectedItem.capacity; const lossValue = diff * costPerMl; if (adjustDetails.reason !== 'adjustment') { const expenseType = adjustDetails.reason === 'personal' ? 'personal' : 'operational'; const expenseDesc = adjustDetails.reason === 'personal' ? `Uso Personal: ${selectedItem.name} (${diff}ml)` : `Merma/Desperdicio: ${selectedItem.name} (${diff}ml)`; const expense = { id: Date.now(), desc: expenseDesc, amount: Math.round(lossValue), category: expenseType, date: new Date().toISOString().split('T')[0] }; setExpenses(prev => [...prev, expense]); } } setShowAdjustModal(false); };

  // --- Layout Helper ---
  const SidebarItem = ({ id, icon: Icon, label }) => (
    <button onClick={() => setActiveTab(id)} className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors text-sm mb-1 ${activeTab === id ? "bg-black text-white font-medium" : "text-gray-500 hover:bg-gray-100"}`}>
      <Icon size={18} /><span>{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-white font-sans text-gray-900 overflow-hidden">
      <aside className="w-56 border-r border-gray-100 flex flex-col p-4 hidden md:flex">
        <div className="mb-6 flex items-center space-x-2 px-2">
          <div className="w-6 h-6 bg-black rounded flex items-center justify-center"><span className="text-white font-bold text-xs">SP</span></div>
          <span className="text-base font-bold">Manager</span>
        </div>
        <nav className="space-y-1 flex-1">
          <SidebarItem id="dashboard" icon={LayoutDashboard} label="Resumen" />
          <SidebarItem id="inventory" icon={Package} label="Inventario" />
          <SidebarItem id="sales" icon={HistoryIcon} label="Historial Ventas" />
          <SidebarItem id="expenses" icon={Wallet} label="Finanzas" />
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto bg-white">
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-6 py-3 flex justify-between items-center h-14">
          <h1 className="text-lg font-bold capitalize">{activeTab === 'dashboard' ? 'Resumen' : activeTab === 'sales' ? 'Historial de Ventas' : activeTab}</h1>
          <div className="flex items-center space-x-3">
             <Button size="sm" variant="secondary" onClick={openAddModal} icon={Plus}>Inversión</Button>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto">
          {/* DASHBOARD VIEW */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-12 gap-6">
              
              {/* --- COLUMNA IZQUIERDA: ANÁLISIS FINANCIERO --- */}
              <div className="col-span-12 lg:col-span-4 space-y-4">
                
                {/* 1. Ganancia Neta Real (Con Popup) */}
                <Card className="p-5 bg-black text-white border-black relative">
                   <div className="flex justify-between items-start mb-3">
                     <h3 className="font-bold text-sm flex items-center text-gray-200"><TrendingUp size={16} className="mr-2"/> Ganancia Neta</h3>
                     <button onClick={() => setShowProfitBreakdown(true)} className="text-gray-400 hover:text-white transition-colors" title="Desglose Ganancia"><Info size={16}/></button>
                   </div>
                   <div className="flex items-end space-x-2">
                     <p className={`text-3xl font-bold ${stats.sebasNetProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>Bs {Math.round(stats.sebasNetProfit).toLocaleString()}</p>
                   </div>
                   <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-800">
                      <span className="text-[10px] text-gray-400">Margen Global:</span>
                      <span className="text-xs font-bold text-white bg-gray-800 px-2 py-0.5 rounded">{stats.globalMarginPercent.toFixed(1)}%</span>
                   </div>
                </Card>

                {/* 2. Flujo de Caja (Dinero en Mano) */}
                <Card className="p-5 border-l-4 border-l-blue-500 relative">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-sm text-gray-900">Dinero Disponible</h3>
                    <button onClick={() => setShowCashBreakdown(true)} className="text-gray-400 hover:text-blue-600 transition-colors"><Info size={16} /></button>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-2">Bs {Math.round(stats.cashOnHand).toLocaleString()}</p>
                  <div className="text-xs text-gray-500 space-y-1">
                    <div className="flex justify-between"><span>Ventas Totales:</span> <span className="text-emerald-600 font-medium">+{stats.totalSales}</span></div>
                    <div className="flex justify-between"><span>Gastos Operativos:</span> <span className="text-red-500">-{stats.operationalExpenses}</span></div>
                    <div className="flex justify-between"><span>Gastos Personales:</span> <span className="text-red-500">-{stats.personalExpenses}</span></div>
                    <div className="flex justify-between"><span>Compras desde Caja:</span> <span className="text-red-500">-{stats.totalInventoryPaidFromCash}</span></div>
                  </div>
                </Card>

                {/* 3. Inversión Activa (NUEVO) */}
                <Card className="p-5 border-l-4 border-l-orange-500 relative">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-sm text-gray-900">Inversión Activa</h3>
                    <button onClick={() => setShowInvestedBreakdown(true)} className="text-gray-400 hover:text-orange-600 transition-colors"><Info size={16} /></button>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-2">Bs {Math.round(stats.activeStockValue).toLocaleString()}</p>
                  <p className="text-xs text-gray-400">Capital en stock y tránsito</p>
                </Card>

                {/* 4. Pasivos */}
                <Card className="p-5 border-l-4 border-l-purple-500">
                  <h3 className="font-bold text-sm mb-1 text-gray-900">Deuda Total Inversores</h3>
                  <p className="text-2xl font-bold text-purple-700 mb-2">Bs {Math.round(stats.totalDebt).toLocaleString()}</p>
                  <p className="text-xs text-gray-400">Capital + Ganancias Pendientes</p>
                </Card>
                
                {/* 5. Resumen Gastos */}
                <Card className="p-0 overflow-hidden">
                   <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 font-bold text-xs text-gray-500">RESUMEN GASTOS</div>
                   <div className="p-5 grid grid-cols-2 gap-4">
                      <div><span className="text-xs text-gray-400">Operativos</span><p className="text-lg font-bold text-gray-800">Bs {stats.operationalExpenses}</p></div>
                      <div><span className="text-xs text-gray-400">Personales</span><p className="text-lg font-bold text-gray-800">Bs {stats.personalExpenses}</p></div>
                   </div>
                </Card>
              </div>

              <div className="col-span-12 lg:col-span-8 space-y-6">
                {/* TRÁNSITO */}
                {inventory.some(i => i.status === 'transit') && (
                  <Card className="p-0 overflow-hidden border-orange-100 shadow-sm">
                    <div className="px-4 py-2 bg-orange-50 border-b border-orange-100 flex items-center justify-between text-orange-800">
                      <div className="flex items-center"><Truck size={14} className="mr-2" /><span className="text-xs font-bold uppercase">En Camino</span></div>
                      <span className="text-[10px] bg-orange-100 px-2 py-0.5 rounded-full">{inventory.filter(i => i.status === 'transit').length} items</span>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {inventory.filter(i => i.status === 'transit').map(item => (
                        <div key={item.id} className="px-4 py-3 flex items-center justify-between hover:bg-orange-50/20 transition-colors">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <p className="text-sm font-bold text-gray-900">{item.name}</p>
                                {item.investor !== 'Sebas' && <Badge color="purple" className="text-[9px] px-1 py-0">{item.investor}</Badge>}
                              </div>
                              <p className="text-xs text-gray-500">{item.brand}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                             {item.tracking && <a href={item.tracking} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 text-xs flex items-center bg-blue-50 px-2 py-1 rounded">UPS <ExternalLink size={10} className="ml-1" /></a>}
                            <Button size="sm" variant="success" className="px-2" onClick={() => handleReceiveItem(item.id)}><CheckCircle size={14} className="mr-1" /> Recibir & Gastos</Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* STOCK DISPONIBLE */}
                <Card className="p-0 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-xs uppercase text-gray-500">Stock Disponible</h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('inventory')} className="text-xs">Ver Todo</Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-white text-gray-400 border-b border-gray-100">
                        <tr>
                          <th className="px-4 py-2 text-[10px] uppercase font-semibold">Perfume</th>
                          <th className="px-4 py-2 text-[10px] uppercase font-semibold">Costo Total</th>
                          <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Restante</th>
                          <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {inventory.filter(i => i.status !== 'transit' && i.status !== 'sold').map(item => {
                          const totalCost = item.baseCost + (item.extraCosts?.reduce((a,b)=>a+b.amount,0) || 0);
                          return (
                            <tr key={item.id} className="hover:bg-gray-50 group">
                              <td className="px-4 py-2">
                                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                <div className="flex items-center space-x-1">
                                  <span className="text-[10px] text-gray-500">{item.brand}</span>
                                  {item.investor !== 'Sebas' && <Badge color="purple" className="px-1 text-[9px] py-0">{item.investor}</Badge>}
                                </div>
                              </td>
                              <td className="px-4 py-2">
                                <span className="text-xs font-bold text-gray-700">Bs {totalCost}</span>
                              </td>
                              <td className="px-4 py-2 text-right">
                                <span className={`text-sm font-bold ${item.remaining < (item.capacity * 0.2) ? 'text-red-500' : 'text-gray-700'}`}>{item.remaining} ml</span>
                              </td>
                              <td className="px-4 py-2 text-right">
                                <div className="flex justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => openEditModal(item)} className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-200 rounded" title="Editar"><Pencil size={14} /></button>
                                  <button onClick={() => { setSelectedItem(item); setShowProductCostsModal(true); }} className="p-1.5 text-gray-400 hover:text-blue-600"><DollarSign size={14} /></button>
                                  <button onClick={() => initSale(item)} className="p-1.5 bg-black text-white rounded shadow-sm text-xs px-3">Vender</button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>

                {/* CUENTAS INVERSIONISTAS */}
                <Card className="overflow-hidden border-purple-100">
                  <div className="p-4 bg-purple-50 border-b border-purple-100 flex justify-between items-center">
                    <h3 className="font-bold text-sm text-purple-900 flex items-center"><Users size={16} className="mr-2"/> Cuentas Inversores</h3>
                  </div>
                  <div className="divide-y divide-purple-50">
                    {stats.investorsList.length > 0 ? stats.investorsList.map((inv, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between">
                        <div>
                           <div className="flex items-center space-x-2">
                             <span className="font-bold text-sm">{inv.name}</span>
                             <Badge color="purple">Deuda: Bs {Math.round(inv.totalOwed)}</Badge>
                           </div>
                           <div className="flex space-x-3 mt-1 text-xs text-gray-500">
                              <span>Cap: {Math.round(inv.capital)}</span>
                              <span>Gan: {Math.round(inv.profit)}</span>
                              <span>Pag: -{Math.round(inv.paid)}</span>
                           </div>
                        </div>
                        <Button size="sm" variant="secondary" className="text-xs" onClick={() => { setSelectedInvestor(inv); setShowPaymentModal(true); }}>Pagar</Button>
                      </div>
                    )) : (
                      <div className="p-4 text-center text-xs text-gray-400">No hay deudas con terceros.</div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* INVENTORY & SALES TABS (Omitted for brevity as unchanged) */}
          {activeTab === 'inventory' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {inventory.map(item => (
                <Card key={item.id} className="p-3 relative group hover:shadow-md transition-shadow flex flex-col h-full">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                       <div className="flex items-center space-x-2 mb-0.5">
                          <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider truncate">{item.brand}</span>
                          {item.investor !== 'Sebas' && <Badge color="purple" className="text-[9px] px-1 py-0">{item.investor}</Badge>}
                       </div>
                       <h3 className="text-sm font-bold text-gray-900 truncate" title={item.name}>{item.name}</h3>
                    </div>
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ml-2 ${item.status === 'sold' ? 'bg-emerald-500' : item.status === 'transit' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                  </div>
                  {item.status !== 'sold' && item.status !== 'transit' && (
                    <div className="mb-3">
                      <div className="flex justify-between text-[10px] text-gray-500 mb-1"><span>Nivel</span><span>{item.remaining}/{item.capacity}ml</span></div>
                      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${item.remaining < (item.capacity * 0.2) ? 'bg-red-500' : 'bg-gray-800'}`} style={{ width: `${(item.remaining / item.capacity) * 100}%` }} />
                      </div>
                    </div>
                  )}
                  <div className="mt-auto pt-2 border-t border-gray-50 flex space-x-1 justify-end">
                    <button onClick={() => openEditModal(item)} className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-100 rounded" title="Editar"><Pencil size={14} /></button>
                    <button onClick={() => { setSelectedItem(item); setShowProductCostsModal(true); }} className="p-1.5 text-gray-400 hover:text-blue-600"><DollarSign size={14} /></button>
                    {item.status !== 'sold' && item.status !== 'transit' && (
                      <>
                         <button onClick={() => { setSelectedItem(item); setAdjustDetails({actualRemaining: item.remaining, reason: 'personal'}); setShowAdjustModal(true); }} className="p-1.5 text-gray-400 hover:text-black"><Scale size={14} /></button>
                         <button onClick={() => initSale(item)} className="px-3 py-1 bg-black text-white text-xs rounded">Vender</button>
                      </>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'sales' && (
            <Card className="overflow-hidden">
               {/* Sales Table */}
               <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                  <h3 className="font-bold text-sm">Historial Detallado de Ventas</h3>
                </div>
               <table className="w-full text-left">
                 <thead className="bg-white border-b border-gray-100 text-gray-400">
                   <tr>
                     <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                     <th className="px-4 py-2 text-[10px] uppercase font-semibold">Producto</th>
                     <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Venta</th>
                     <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Ganancia Total</th>
                     <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Tu Parte</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-50">
                   {salesHistory.slice().reverse().map(sale => (
                     <tr key={sale.id} className="hover:bg-gray-50">
                       <td className="px-4 py-2 text-xs text-gray-500">{sale.date}</td>
                       <td className="px-4 py-2">
                         <p className="text-sm font-medium text-gray-900">{sale.itemName}</p>
                         <div className="text-[10px] text-gray-500">{sale.type === 'whole' ? 'Botella' : `Decant ${sale.decantSize}ml`}</div>
                       </td>
                       <td className="px-4 py-2 text-right text-sm font-medium">Bs {sale.price}</td>
                       <td className="px-4 py-2 text-right text-sm text-gray-600 font-medium">Bs {Number(sale.profit).toFixed(2)}</td>
                       <td className="px-4 py-2 text-right text-sm font-bold text-emerald-600">Bs {sale.split ? Number(sale.split.ownerBs).toFixed(2) : 0}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>
            </Card>
          )}
          
          {activeTab === 'expenses' && (
             <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                   <Card className="p-4 bg-orange-50 border-orange-100">
                      <p className="text-xs text-orange-800 uppercase font-bold">Gastos Operativos (Generales)</p>
                      <p className="text-2xl font-bold text-orange-900 mt-1">Bs {stats.operationalExpenses}</p>
                   </Card>
                   <Card className="p-4 bg-purple-50 border-purple-100">
                      <p className="text-xs text-purple-800 uppercase font-bold">Gastos Personales</p>
                      <p className="text-2xl font-bold text-purple-900 mt-1">Bs {stats.personalExpenses}</p>
                   </Card>
                </div>

                <Card className="overflow-hidden">
                  <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                      <h3 className="font-bold text-sm">Historial de Pagos</h3>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-white border-b border-gray-100 text-gray-400">
                      <tr>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold">Inversor</th>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {investorPayments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 text-xs text-gray-500">{pay.date}</td>
                          <td className="px-4 py-2 text-sm font-medium text-purple-700">{pay.investor}</td>
                          <td className="px-4 py-2 text-sm font-bold text-right text-gray-900">Bs {pay.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>

                <Card className="overflow-hidden">
                  <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                      <h3 className="font-bold text-sm">Gastos Generales</h3>
                      <Button size="sm" onClick={() => setShowExpenseModal(true)} icon={Plus}>Nuevo</Button>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-white border-b border-gray-100 text-gray-400">
                      <tr>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold">Concepto</th>
                        <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {expenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 text-xs text-gray-500">{exp.date}</td>
                          <td className="px-4 py-2">
                            <p className="text-sm font-medium text-gray-900">{exp.desc}</p>
                            <Badge color={exp.category === 'operational' ? 'orange' : 'purple'} className="mt-1">{exp.category === 'operational' ? 'NEGOCIO' : 'PERSONAL'}</Badge>
                          </td>
                          <td className="px-4 py-2 text-sm font-bold text-right">- Bs {exp.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
            </div>
          )}
        </div>
      </main>

      {/* --- MODALS --- */}
      
      {/* 1. Popup Desglose Caja */}
      {showCashBreakdown && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-sm text-gray-800">Desglose de Caja</h3>
              <button onClick={() => setShowCashBreakdown(false)} className="text-gray-400 hover:text-black"><X size={18}/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="text-center pb-4 border-b border-gray-100">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">TOTAL FÍSICO</p>
                <p className="text-3xl font-bold text-gray-900">Bs {Math.round(stats.cashOnHand).toLocaleString()}</p>
                <p className="text-[10px] text-gray-400 mt-1">Dinero real en cuentas</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-purple-700">Deuda Inversores</p>
                    <p className="text-[10px] text-gray-400">Capital + Ganancias</p>
                  </div>
                  <span className="font-bold text-red-500">- Bs {Math.round(stats.totalDebt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200">
                  <div>
                    <p className="text-sm font-bold text-emerald-700">Tu Disponibilidad</p>
                    <p className="text-[10px] text-gray-400">Dinero libre para usar</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-lg">Bs {Math.round(stats.sebasCash).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Popup Desglose Ganancia */}
      {showProfitBreakdown && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-sm text-gray-800">Desglose de Ganancias</h3>
              <button onClick={() => setShowProfitBreakdown(false)} className="text-gray-400 hover:text-black"><X size={18}/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="text-center pb-4 border-b border-gray-100">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">GANANCIA GLOBAL NEGOCIO</p>
                <p className="text-3xl font-bold text-gray-900">Bs {Math.round(stats.globalNetProfit).toLocaleString()}</p>
                <p className="text-[10px] text-gray-400 mt-1">Total ganado por todos los socios</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-purple-700">Ganancia Inversores</p>
                  </div>
                  <span className="font-medium text-gray-600">Bs {Math.round(stats.globalNetProfit - stats.sebasNetProfit).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200">
                  <div>
                    <p className="text-sm font-bold text-emerald-700">Tu Ganancia Neta</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-lg">Bs {Math.round(stats.sebasNetProfit).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Popup Desglose Inversión (NUEVO) */}
      {showInvestedBreakdown && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-sm text-gray-800">Desglose de Inversión</h3>
              <button onClick={() => setShowInvestedBreakdown(false)} className="text-gray-400 hover:text-black"><X size={18}/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="text-center pb-4 border-b border-gray-100">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">INVERSIÓN TOTAL ACTIVA</p>
                <p className="text-3xl font-bold text-gray-900">Bs {Math.round(stats.activeStockValue).toLocaleString()}</p>
                <p className="text-[10px] text-gray-400 mt-1">Capital retenido en productos</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-purple-700">Capital Terceros</p>
                  </div>
                  <span className="font-medium text-gray-600">Bs {Math.round(stats.othersInvestedActive).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200">
                  <div>
                    <p className="text-sm font-bold text-emerald-700">Tu Capital</p>
                  </div>
                  <span className="font-bold text-emerald-600 text-lg">Bs {Math.round(stats.sebasInvestedActive).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resto de Modales (Add, Edit, Sale, etc.) permanecen igual... */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-sm">{isEditing ? 'Editar Inversión' : 'Nueva Inversión'}</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-black">&times;</button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Perfume</label>
                  <input type="text" className="w-full border border-gray-200 rounded-lg p-2 text-sm" placeholder="Ej. Haltane" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Marca</label>
                  <input type="text" className="w-full border border-gray-200 rounded-lg p-2 text-sm" placeholder="Ej. PdM" value={newItem.brand} onChange={e => setNewItem({...newItem, brand: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Costo Base (Bs)</label>
                  <input type="number" className="w-full border border-gray-200 rounded-lg p-2 text-sm" placeholder="0.00" value={newItem.baseCost} onChange={e => setNewItem({...newItem, baseCost: e.target.value})} />
                </div>
              </div>

              {/* SECCIÓN ORIGEN DEL DINERO */}
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                 <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-blue-800 flex items-center"><Coins size={12} className="mr-1"/> ¿Origen del Dinero?</span>
                    <span className="text-[10px] text-blue-600">Disp: Bs {Math.round(stats.sebasCash)}</span>
                 </div>
                 <div className="flex space-x-2 text-xs mb-2">
                    <button 
                      onClick={() => setNewItem({...newItem, fundingSource: 'pocket'})}
                      className={`flex-1 py-1.5 rounded border ${newItem.fundingSource === 'pocket' ? 'bg-white border-blue-500 text-blue-700 shadow-sm font-bold' : 'border-transparent text-gray-500 hover:bg-blue-100'}`}
                    >
                      Bolsillo (Nuevo)
                    </button>
                    <button 
                      onClick={() => setNewItem({...newItem, fundingSource: 'cash'})}
                      className={`flex-1 py-1.5 rounded border ${newItem.fundingSource === 'cash' ? 'bg-white border-blue-500 text-blue-700 shadow-sm font-bold' : 'border-transparent text-gray-500 hover:bg-blue-100'}`}
                    >
                      Caja (Reinv.)
                    </button>
                    <button 
                      onClick={() => setNewItem({...newItem, fundingSource: 'mixed'})}
                      className={`flex-1 py-1.5 rounded border ${newItem.fundingSource === 'mixed' ? 'bg-white border-blue-500 text-blue-700 shadow-sm font-bold' : 'border-transparent text-gray-500 hover:bg-blue-100'}`}
                    >
                      Mixto
                    </button>
                 </div>
                 {newItem.fundingSource === 'mixed' && (
                   <div className="animate-in fade-in slide-in-from-top-1">
                      <label className="block text-[10px] font-bold text-blue-800 mb-1">Monto sacado de Caja</label>
                      <input 
                        type="number" 
                        className="w-full border border-blue-200 rounded p-1.5 text-xs" 
                        placeholder="Cuánto pusiste de la caja?"
                        value={newItem.paidFromCash} 
                        onChange={e => setNewItem({...newItem, paidFromCash: e.target.value})} 
                      />
                   </div>
                 )}
              </div>

              <div className="bg-purple-50 p-3 rounded-lg border border-purple-100">
                <div className="flex justify-between items-center mb-2">
                   <label className="text-xs font-bold text-purple-800">Inversionista (Dueño del Item)</label>
                   <select className="text-xs border border-purple-200 rounded p-1" value={newItem.investor === "Sebas" ? "Sebas" : "Otro"} onChange={(e) => { const val = e.target.value; setNewItem(prev => ({ ...prev, investor: val === "Sebas" ? "Sebas" : "", splitOwner: val === "Sebas" ? 100 : 70, splitInvestor: val === "Sebas" ? 0 : 30 })); }}>
                     <option value="Sebas">Yo (Sebas)</option>
                     <option value="Otro">Otro Inversor</option>
                   </select>
                </div>
                {newItem.investor !== "Sebas" && (
                   <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                      <input type="text" className="w-full border border-purple-200 rounded-lg p-2 text-sm" placeholder="Nombre Inversionista" value={newItem.investor} onChange={e => setNewItem({...newItem, investor: e.target.value})} />
                      <div className="flex items-center space-x-2">
                        <div className="flex-1">
                          <label className="text-[10px] text-purple-600">Comisión Sebas %</label>
                          <input type="number" className="w-full border border-purple-200 rounded p-1 text-xs" value={newItem.splitOwner} onChange={e => setNewItem({...newItem, splitOwner: e.target.value, splitInvestor: 100 - e.target.value})} />
                        </div>
                      </div>
                   </div>
                )}
              </div>
              <div className="pt-2 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-3">
                   <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">Capacidad (ml)</label>
                      <input type="number" className="w-full border border-gray-200 rounded-lg p-2 text-sm" value={newItem.capacity} onChange={e => setNewItem({...newItem, capacity: e.target.value})} />
                   </div>
                   {!isEditing && newItem.isUsed && (
                     <div>
                        <label className="block text-xs font-bold text-emerald-600 mb-1">Líquido Actual</label>
                        <input type="number" className="w-full border border-emerald-200 bg-emerald-50 rounded-lg p-2 text-sm font-bold text-emerald-800" value={newItem.remaining} onChange={e => setNewItem({...newItem, remaining: e.target.value})} />
                     </div>
                   )}
                </div>
              </div>
               <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Link UPS / Tracking (Opcional)</label>
                <input type="text" className="w-full border border-gray-200 rounded-lg p-2 text-sm" placeholder="https://..." value={newItem.tracking} onChange={e => setNewItem({...newItem, tracking: e.target.value})} />
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end space-x-2">
              <Button size="sm" variant="secondary" onClick={() => setShowAddModal(false)}>Cancelar</Button>
              <Button size="sm" onClick={handleSaveItem}>Guardar</Button>
            </div>
          </div>
        </div>
      )}

      {/* Sale Modal */}
      {showSaleModal && selectedItem && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-sm">Registrar Venta</h3>
              <p className="text-xs text-gray-500">{selectedItem.name}</p>
            </div>
            <div className="p-5 space-y-6">
              <div className="flex bg-gray-100 p-1 rounded-lg">
                <button onClick={() => setSaleDetails({...saleDetails, type: 'whole'})} className={`flex-1 py-1.5 text-xs font-bold rounded transition-all ${saleDetails.type === 'whole' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}>Botella</button>
                <button onClick={() => setSaleDetails({...saleDetails, type: 'decant'})} className={`flex-1 py-1.5 text-xs font-bold rounded transition-all ${saleDetails.type === 'decant' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}>Decant</button>
              </div>

              {saleDetails.type === 'decant' && (
                <div>
                   <label className="block text-xs font-bold text-gray-500 mb-2">Tamaño</label>
                   <div className="grid grid-cols-3 gap-2">
                     {[2, 5, 10].map(size => (
                       <button key={size} onClick={() => setSaleDetails({...saleDetails, decantSize: size})} className={`py-2 border rounded-lg text-sm font-bold transition-colors ${saleDetails.decantSize === size ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>{size}ml</button>
                     ))}
                   </div>
                </div>
              )}

              <div>
                <div className="flex justify-between mb-1">
                  <label className="block text-xs font-bold text-gray-500">Precio de Venta (Bs)</label>
                  <span className="text-xs text-red-500 font-medium">Mínimo (Costo): Bs {Math.round(saleDetails.minPrice)}</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">Bs</span>
                  <input type="number" className="w-full pl-8 border border-gray-200 rounded-lg p-2 text-lg font-bold focus:border-black focus:ring-0 outline-none" placeholder="0.00" value={saleDetails.price} onChange={e => setSaleDetails({...saleDetails, price: e.target.value})} />
                </div>
                
                {Number(saleDetails.price) > 0 && (
                  <div className={`mt-2 p-2 rounded-lg flex justify-between items-center ${saleDetails.marginPercent > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                     <span className="text-xs font-bold">Margen / Conversión:</span>
                     <span className="text-sm font-black">{saleDetails.marginPercent.toFixed(1)}%</span>
                  </div>
                )}
              </div>

              {selectedItem.investor !== 'Sebas' && Number(saleDetails.price) > 0 && (
                 <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 animate-in fade-in slide-in-from-top-2">
                    <div className="flex justify-between items-center mb-3">
                       <span className="text-xs font-bold text-purple-800 flex items-center"><Users size={12} className="mr-1"/> Distribución de Ganancia</span>
                       <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-0.5 rounded">
                         Total Ganancia: Bs {saleDetails.grossProfit.toFixed(2)}
                       </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] text-purple-700 font-bold mb-1 block">Tu Parte (Sebas)</label>
                          <div className="relative mb-2">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">Bs</span>
                            <input type="number" className="w-full pl-6 border border-purple-200 rounded p-1.5 text-sm font-bold text-gray-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500" value={saleDetails.ownerAmount} onChange={(e) => handleOwnerAmountChange(e.target.value)} />
                          </div>
                       </div>
                       <div>
                          <label className="text-[10px] text-purple-700 font-bold mb-1 block">Inversor ({selectedItem.investor})</label>
                          <div className="relative mb-2">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">Bs</span>
                            <input type="number" disabled className="w-full pl-6 border border-gray-200 bg-gray-50 rounded p-1.5 text-sm font-medium text-gray-600" value={saleDetails.investorAmount} />
                          </div>
                       </div>
                    </div>
                 </div>
              )}
            </div>
            <div className="p-4 bg-gray-50 flex justify-end space-x-2">
              <Button size="sm" variant="secondary" onClick={() => setShowSaleModal(false)}>Cancelar</Button>
              <Button size="sm" onClick={confirmSale}>Confirmar Venta</Button>
            </div>
          </div>
        </div>
      )}

      {/* Costs Modal */}
      {showProductCostsModal && selectedItem && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
               <div><h3 className="font-bold text-sm">Costos Específicos</h3><p className="text-xs text-gray-500">{selectedItem.name}</p></div>
               <button onClick={() => setShowProductCostsModal(false)} className="text-gray-400 hover:text-black">&times;</button>
             </div>
             <div className="p-5 space-y-4">
               <div className="bg-gray-50 p-3 rounded-lg space-y-2 border border-gray-100">
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Costo Base Compra:</span><span className="font-medium">Bs {selectedItem.baseCost}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Inversionista:</span><span className="font-medium text-purple-700">{selectedItem.investor}</span></div>
               </div>
               <div>
                 <h4 className="text-xs font-bold text-gray-900 mb-2 uppercase">Costos Adicionales</h4>
                 <div className="space-y-2 mb-3">
                   {selectedItem.extraCosts && selectedItem.extraCosts.length > 0 ? (
                     selectedItem.extraCosts.map(cost => (
                       <div key={cost.id} className="flex justify-between items-center text-sm p-2 bg-white border border-gray-100 rounded shadow-sm">
                         <div>
                           <span className="text-gray-700 block">{cost.desc}</span>
                           <span className="text-[10px] text-gray-400">Pagado por: {cost.paidBy || 'N/A'}</span>
                         </div>
                         <div className="flex items-center"><span className="font-bold mr-3 text-red-600">- Bs {cost.amount}</span><button onClick={() => deleteProductCost(cost.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={12}/></button></div>
                       </div>
                     ))
                   ) : <p className="text-xs text-gray-400 italic text-center py-2">No hay costos extras. ¡Agrega aduana o envío aquí!</p>}
                 </div>
                 <div className="flex flex-col space-y-2 mt-2 bg-gray-50 p-2 rounded border border-gray-200">
                   <div className="flex space-x-2">
                     <input type="text" placeholder="Descripción" className="flex-1 border border-gray-200 rounded p-1.5 text-xs" value={newProductCost.desc} onChange={e => setNewProductCost({...newProductCost, desc: e.target.value})} />
                     <input type="number" placeholder="Monto" className="w-20 border border-gray-200 rounded p-1.5 text-xs" value={newProductCost.amount} onChange={e => setNewProductCost({...newProductCost, amount: e.target.value})} />
                   </div>
                   <div className="flex items-center justify-between">
                     <label className="text-xs text-gray-500">¿Quién pagó?</label>
                     <select className="text-xs border border-gray-200 rounded p-1 bg-white" value={newProductCost.paidBy} onChange={e => setNewProductCost({...newProductCost, paidBy: e.target.value})}>
                       <option value="Sebas">Sebas (Yo)</option>
                       {selectedItem.investor !== 'Sebas' && <option value={selectedItem.investor}>{selectedItem.investor}</option>}
                     </select>
                     <Button size="sm" onClick={handleAddProductCost} icon={Plus} className="ml-2">Agregar</Button>
                   </div>
                 </div>
               </div>
             </div>
           </div>
        </div>
      )}

      {/* Adjust Modal */}
      {showAdjustModal && selectedItem && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
             <div className="p-4 border-b border-gray-100 flex items-center space-x-3 bg-gray-50"><Scale size={18} /><div><h3 className="font-bold text-sm">Ajustar Stock</h3><p className="text-xs text-gray-500">{selectedItem.name}</p></div></div>
            <div className="p-5 space-y-4">
               <div><label className="block text-xs font-bold text-gray-900 mb-2">Realidad (ml)</label><input type="number" className="w-full border-2 border-black rounded-lg p-3 text-xl font-bold text-center" value={adjustDetails.actualRemaining} onChange={(e) => setAdjustDetails({...adjustDetails, actualRemaining: e.target.value})} /></div>
               {adjustDetails.actualRemaining && Number(adjustDetails.actualRemaining) < selectedItem.remaining && (<div><label className="block text-xs font-bold text-gray-500 mb-2">Motivo Diferencia</label><select className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white" value={adjustDetails.reason} onChange={(e) => setAdjustDetails({...adjustDetails, reason: e.target.value})}><option value="personal">Uso Personal</option><option value="loss">Desperdicio</option><option value="adjustment">Error Cálculo</option></select></div>)}
            </div>
            <div className="p-4 bg-gray-50 flex justify-end space-x-2"><Button size="sm" variant="secondary" onClick={() => setShowAdjustModal(false)}>Cancelar</Button><Button size="sm" onClick={confirmAdjustment}>Confirmar</Button></div>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50"><h3 className="font-bold text-sm">Nuevo Gasto General</h3></div>
            <div className="p-5 space-y-4">
              <div><label className="block text-xs font-bold text-gray-500 mb-1">Descripción</label><input type="text" className="w-full border border-gray-200 rounded-lg p-2 text-sm" value={newExpense.desc} onChange={e => setNewExpense({...newExpense, desc: e.target.value})} /></div>
              <div><label className="block text-xs font-bold text-gray-500 mb-1">Monto (Bs)</label><input type="number" className="w-full border border-gray-200 rounded-lg p-2 text-sm" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                  <div onClick={() => setNewExpense({...newExpense, category: 'operational'})} className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center transition-all ${newExpense.category === 'operational' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:bg-gray-50'}`}><Truck className={newExpense.category === 'operational' ? 'text-orange-600' : 'text-gray-400'} size={20} /><span className={`text-[10px] font-bold mt-1 ${newExpense.category === 'operational' ? 'text-orange-700' : 'text-gray-500'}`}>OPERATIVO</span></div>
                   <div onClick={() => setNewExpense({...newExpense, category: 'personal'})} className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center transition-all ${newExpense.category === 'personal' ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:bg-gray-50'}`}><Wallet className={newExpense.category === 'personal' ? 'text-purple-600' : 'text-gray-400'} size={20} /><span className={`text-[10px] font-bold mt-1 ${newExpense.category === 'personal' ? 'text-purple-700' : 'text-gray-500'}`}>PERSONAL</span></div>
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end space-x-2"><Button size="sm" variant="secondary" onClick={() => setShowExpenseModal(false)}>Cancelar</Button><Button size="sm" onClick={handleAddExpense}>Guardar</Button></div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedInvestor && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="p-4 border-b border-gray-100 bg-purple-50"><h3 className="font-bold text-sm text-purple-900">Registrar Pago a {selectedInvestor.name}</h3><p className="text-xs text-purple-600 mt-1">Deuda Total Actual: Bs {Math.round(selectedInvestor.totalOwed)}</p></div>
             <div className="p-5 space-y-4">
               <div><label className="block text-xs font-bold text-gray-500 mb-1">Monto a Pagar (Bs)</label><input type="number" autoFocus className="w-full border-2 border-purple-200 rounded-lg p-2 text-lg font-bold text-purple-900" placeholder="0.00" value={newPayment.amount} onChange={e => setNewPayment({...newPayment, amount: e.target.value})} /></div>
               <div><label className="block text-xs font-bold text-gray-500 mb-1">Nota</label><input type="text" className="w-full border border-gray-200 rounded-lg p-2 text-sm" placeholder="Ej. Pago parcial..." value={newPayment.note} onChange={e => setNewPayment({...newPayment, note: e.target.value})} /></div>
             </div>
             <div className="p-4 bg-gray-50 flex justify-end space-x-2"><Button size="sm" variant="secondary" onClick={() => setShowPaymentModal(false)}>Cancelar</Button><Button size="sm" onClick={handleRegisterPayment}>Confirmar Pago</Button></div>
          </div>
        </div>
      )}

    </div>
  );
}