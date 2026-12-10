import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import {
  IoBuildOutline,
  IoPersonAddOutline,
  IoCalendarOutline,
  IoCashOutline,
  IoCheckmarkDoneCircleOutline,
  IoPeopleOutline,
  IoPrintOutline,
  IoPencilOutline,
  IoTrashOutline,
  IoCloseOutline,
  IoEyeOutline,
  IoDocumentTextOutline,
  IoAddCircleOutline,
  IoWalletOutline,
  IoConstructOutline,
  IoCardOutline,
} from 'react-icons/io5';

const formatRupiahInput = (val) => {
  if (val === undefined || val === null || val === '') return '';
  const cleanNumber = String(val).replace(/\D/g, '');
  if (!cleanNumber) return '';
  return new Intl.NumberFormat('id-ID').format(cleanNumber);
};

const parseRupiahInput = (val) => {
  const cleanNumber = String(val).replace(/\D/g, '');
  return cleanNumber ? Number(cleanNumber) : 0;
};

// Hitung Senin - Minggu untuk minggu berjalan
const getCurrentWeekRange = () => {
  const now = new Date();
  const day = now.getDay(); // 0=Min, 1=Sen, ..., 6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { start: fmt(monday), end: fmt(sunday) };
};

export const MechanicsView = () => {
  const [activeSubTab, setActiveSubTab] = useState('recap'); // 'recap' | 'manage'
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(false);

  // Mode Periode: 'weekly' (default sesuai sistem gajian mingguan MD Garage) atau 'monthly'
  const [periodMode, setPeriodMode] = useState('weekly');
  const defaultWeek = getCurrentWeekRange();
  const [weekStart, setWeekStart] = useState(defaultWeek.start);
  const [weekEnd, setWeekEnd] = useState(defaultWeek.end);

  const currentMonthStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr());

  const [recapData, setRecapData] = useState(null);
  const [loadingRecap, setLoadingRecap] = useState(false);

  // Modal Tambah/Edit Mekanik & Karyawan
  const [showModal, setShowModal] = useState(false);
  const [editingMechanic, setEditingMechanic] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', daily_wage: 0, commission_rate: 50 });
  const [formError, setFormError] = useState(null);

  // Modal Detail Rincian Pekerjaan
  const [selectedMechanicJobs, setSelectedMechanicJobs] = useState(null);

  // Modal Bayar Gaji -> Otomatis Catat Pengeluaran
  const [payModalMech, setPayModalMech] = useState(null);
  const [payForm, setPayForm] = useState({
    work_days: 6,
    daily_wage: 0,
    bonus: 0,
    include_commission: true,
    commission_amount: 0,
    payment_method: 'CASH',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState(null);

  // Modal Input Jasa Manual Langsung
  const [showManualJobModal, setShowManualJobModal] = useState(false);
  const [manualJobLoading, setManualJobLoading] = useState(false);
  const [manualJobError, setManualJobError] = useState(null);
  const [manualJobForm, setManualJobForm] = useState({
    mechanic_name: '',
    is_custom_mechanic: false,
    service_name: '',
    vehicle_plate: '',
    vehicle_model: '',
    price: 0,
    commission_rate: 50,
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const fetchMechanics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/mechanics?include_inactive=true');
      setMechanics(res.data?.data || []);
    } catch (e) {
      console.error('Gagal mengambil daftar mekanik:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecap = async (mode = periodMode, m = selectedMonth, ws = weekStart, we = weekEnd) => {
    try {
      setLoadingRecap(true);
      const url = mode === 'weekly'
        ? `/mechanics/recap/monthly?startDate=${ws}&endDate=${we}`
        : `/mechanics/recap/monthly?month=${m}`;
      const res = await api.get(url);
      setRecapData(res.data?.data || null);
    } catch (e) {
      console.error('Gagal mengambil rekap mekanik:', e);
    } finally {
      setLoadingRecap(false);
    }
  };

  useEffect(() => {
    fetchMechanics();
    fetchRecap('weekly', selectedMonth, weekStart, weekEnd);
  }, []);

  const refreshAll = () => {
    fetchMechanics();
    fetchRecap(periodMode, selectedMonth, weekStart, weekEnd);
  };

  const handleOpenModal = (mechanic = null) => {
    setEditingMechanic(mechanic);
    setFormError(null);
    if (mechanic) {
      setFormData({
        name: mechanic.name,
        phone: mechanic.phone || '',
        daily_wage: Number(mechanic.daily_wage || 0),
        commission_rate: (mechanic.commission_rate !== undefined && mechanic.commission_rate !== null) ? Number(mechanic.commission_rate) : 50,
      });
    } else {
      setFormData({ name: '', phone: '', daily_wage: 0, commission_rate: 50 });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Nama karyawan / mekanik wajib diisi');
      return;
    }

    try {
      if (editingMechanic) {
        await api.put(`/mechanics/${editingMechanic.id}`, formData);
      } else {
        await api.post('/mechanics', formData);
      }
      setShowModal(false);
      refreshAll();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Gagal menyimpan data karyawan');
    }
  };

  const handleDeleteMechanic = async (mechanic) => {
    if (!window.confirm(`Yakin ingin menghapus karyawan "${mechanic.name}" dari sistem bengkel?`)) return;
    try {
      await api.delete(`/mechanics/${mechanic.id}`);
      refreshAll();
    } catch (e) {
      alert(e.response?.data?.message || 'Gagal menghapus data karyawan');
    }
  };

  const handleToggleActive = async (mechanic) => {
    const confirmText = mechanic.is_active
      ? `Nonaktifkan "${mechanic.name}"? (Tidak akan muncul di pilihan kasir)`
      : `Aktifkan kembali "${mechanic.name}"?`;
    if (!window.confirm(confirmText)) return;
    try {
      await api.put(`/mechanics/${mechanic.id}`, { is_active: !mechanic.is_active });
      refreshAll();
    } catch (e) {
      alert('Gagal mengubah status karyawan');
    }
  };

  const handleOpenPayModal = (m) => {
    setPayError(null);
    const hasCommission = Number(m.total_commission || 0) > 0;
    const dailyWage = Number(m.daily_wage || 0);
    setPayForm({
      work_days: periodMode === 'weekly' ? 6 : 26,
      daily_wage: dailyWage,
      bonus: 0,
      include_commission: hasCommission && dailyWage === 0 ? true : hasCommission,
      commission_amount: Number(m.total_commission || 0),
      payment_method: 'CASH',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setPayModalMech(m);
  };

  const payTotal =
    (Number(payForm.work_days || 0) * Number(payForm.daily_wage || 0)) +
    Number(payForm.bonus || 0) +
    (payForm.include_commission ? Number(payForm.commission_amount || 0) : 0);

  const handleSubmitPaySalary = async (e) => {
    e.preventDefault();
    if (!payModalMech) return;
    if (payTotal <= 0) {
      setPayError('Total gaji yang dibayarkan harus lebih dari Rp 0');
      return;
    }

    try {
      setPayLoading(true);
      setPayError(null);
      const periodLabel = periodMode === 'weekly' ? `${weekStart} s/d ${weekEnd}` : `Bulan ${selectedMonth}`;
      await api.post('/mechanics/pay-salary', {
        mechanic_name: payModalMech.name,
        period_label: periodLabel,
        work_days: Number(payForm.work_days || 0),
        daily_wage: Number(payForm.daily_wage || 0),
        bonus: Number(payForm.bonus || 0),
        commission_amount: payForm.include_commission ? Number(payForm.commission_amount || 0) : 0,
        total_amount: payTotal,
        payment_method: payForm.payment_method,
        date: payForm.date,
        notes: payForm.notes.trim(),
      });
      setPayModalMech(null);
      fetchRecap(periodMode, selectedMonth, weekStart, weekEnd);
      alert(`✓ Gaji ${payModalMech.name} (Rp ${payTotal.toLocaleString('id-ID')}) berhasil dibayarkan dan otomatis masuk ke Pengeluaran Bengkel!`);
    } catch (err) {
      setPayError(err.response?.data?.message || 'Gagal mencatat pembayaran gaji ke pengeluaran');
    } finally {
      setPayLoading(false);
    }
  };

  const handleOpenManualJobModal = (presetMechanicName = '') => {
    setManualJobError(null);
    const defaultMechObj = presetMechanicName
      ? mechanics.find(m => m.name === presetMechanicName)
      : mechanics.find(m => m.is_active);
    const defaultMech = defaultMechObj?.name || presetMechanicName || '';
    const defaultRate = defaultMechObj ? (defaultMechObj.commission_rate ?? 50) : 50;
    setManualJobForm({
      mechanic_name: defaultMech,
      is_custom_mechanic: !defaultMech,
      service_name: '',
      vehicle_plate: '',
      vehicle_model: '',
      price: 0,
      commission_rate: defaultRate,
      date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setShowManualJobModal(true);
  };

  const handleSubmitManualJob = async (e) => {
    e.preventDefault();
    if (!manualJobForm.service_name.trim()) {
      setManualJobError('Nama pekerjaan / jasa servis wajib diisi');
      return;
    }
    const numPrice = Number(manualJobForm.price) || 0;
    if (numPrice <= 0) {
      setManualJobError('Tarif jasa harus lebih dari Rp 0');
      return;
    }
    if (!manualJobForm.mechanic_name.trim()) {
      setManualJobError('Nama mekanik wajib diisi atau dipilih');
      return;
    }

    try {
      setManualJobLoading(true);
      setManualJobError(null);
      await api.post('/mechanics/manual-job', {
        mechanic_name: manualJobForm.mechanic_name.trim(),
        service_name: manualJobForm.service_name.trim(),
        vehicle_plate: manualJobForm.vehicle_plate.trim().toUpperCase(),
        vehicle_model: manualJobForm.vehicle_model.trim(),
        price: numPrice,
        commission_rate: Number(manualJobForm.commission_rate) || 50,
        date: manualJobForm.date,
        notes: manualJobForm.notes.trim(),
      });
      setShowManualJobModal(false);
      refreshAll();
      alert('Pekerjaan jasa mekanik berhasil dicatat & disinkronkan ke Rekap!');
    } catch (err) {
      setManualJobError(err.response?.data?.message || 'Gagal menyimpan pekerjaan jasa manual');
    } finally {
      setManualJobLoading(false);
    }
  };

  const handleDeleteManualJob = async (jobId) => {
    if (!window.confirm('Yakin ingin menghapus entri pekerjaan manual ini? Data transaksi terkait juga akan dihapus.')) return;
    try {
      await api.delete(`/mechanics/manual-job/${jobId}`);
      if (selectedMechanicJobs) {
        setSelectedMechanicJobs(prev => ({
          ...prev,
          jobs: prev.jobs.filter(j => j.id !== jobId)
        }));
      }
      fetchRecap(periodMode, selectedMonth, weekStart, weekEnd);
    } catch (e) {
      alert('Gagal menghapus entri jasa manual');
    }
  };

  const handlePrintSlip = (m) => {
    const printWindow = window.open('', '_blank', 'width=750,height=850');
    if (!printWindow) {
      alert('Popup diblokir oleh browser. Izinkan popup untuk mencetak slip gaji.');
      return;
    }
    const periodLabel = recapData?.period || (periodMode === 'weekly' ? `${weekStart} s/d ${weekEnd}` : selectedMonth);
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Slip Gaji & Komisi - ${m.name}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 30px; color: #1e293b; font-size: 13px; line-height: 1.5; }
          .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
          .header h2 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 1px; color: #0f172a; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
          .meta { display: flex; justify-content: space-between; margin-bottom: 18px; font-size: 12px; background: #f8fafc; padding: 12px 14px; border-radius: 6px; border: 1px solid #e2e8f0; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th { background: #f1f5f9; text-align: left; padding: 8px 10px; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; }
          td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
          .total-box { margin-top: 15px; padding: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; }
          .total-row { display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px; }
          .total-highlight { font-size: 16px; font-weight: 800; color: #15803d; border-top: 2px dashed #cbd5e1; padding-top: 10px; margin-top: 8px; }
          .signatures { display: flex; justify-content: space-between; margin-top: 55px; text-align: center; }
          .sig-box { width: 200px; }
          .sig-line { border-bottom: 1px solid #0f172a; margin-top: 60px; margin-bottom: 5px; }
          @media print { body { padding: 15px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>MD GARAGE</h2>
          <p>Bengkel Motor & Sparepart • Slip Gaji & Rekap Jasa Mekanik</p>
        </div>
        <div class="meta">
          <div>
            <div><strong>Nama Karyawan:</strong> ${m.name}</div>
            <div><strong>No Kontak:</strong> ${m.phone || '-'}</div>
            <div><strong>Gaji Harian:</strong> Rp ${Number(m.daily_wage || 0).toLocaleString('id-ID')}/hari</div>
            <div><strong>Bagi Hasil Jasa:</strong> ${m.total_revenue > 0 ? Math.round((m.total_commission / m.total_revenue) * 100) : (m.commission_rate ?? 50)}%</div>
          </div>
          <div style="text-align: right;">
            <div><strong>Periode:</strong> ${periodLabel}</div>
            <div><strong>Tanggal Cetak:</strong> ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div><strong>Total Pekerjaan Jasa:</strong> ${m.jobs?.length || 0} Unit</div>
          </div>
        </div>
        ${(m.jobs && m.jobs.length > 0) ? `
        <table>
          <thead>
            <tr>
              <th style="width: 30px;">No</th>
              <th>No Nota</th>
              <th>Tanggal</th>
              <th>Motor</th>
              <th>Pekerjaan Jasa</th>
              <th style="text-align: right;">Tarif Jasa (Rp)</th>
              <th style="text-align: right;">Komisi (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${m.jobs.map((j, i) => `
              <tr>
                <td>${i + 1}</td>
                <td style="font-family: monospace; font-weight: 600;">${j.invoice_number}</td>
                <td>${new Date(j.date).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' })}</td>
                <td>${j.vehicle_model !== '-' ? j.vehicle_model : '-'}</td>
                <td style="font-weight: 600;">${j.service_name}</td>
                <td style="text-align: right; font-family: monospace;">Rp ${Number(j.subtotal || j.price).toLocaleString('id-ID')}</td>
                <td style="text-align: right; font-weight: bold; color: #15803d; font-family: monospace;">Rp ${Number(j.commission).toLocaleString('id-ID')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>` : '<p style="color:#64748b;font-style:italic;">Belum ada rincian komisi jasa pada periode ini.</p>'}
        <div class="total-box">
          <div class="total-row">
            <span>Total Nilai Jasa Dikerjakan:</span>
            <span style="font-family: monospace; font-weight: 600;">Rp ${Number(m.total_revenue || 0).toLocaleString('id-ID')}</span>
          </div>
          <div class="total-row">
            <span>Hak Komisi Jasa:</span>
            <span style="font-family: monospace; font-weight: 600;">Rp ${Number(m.total_commission || 0).toLocaleString('id-ID')}</span>
          </div>
          <div class="total-row total-highlight">
            <span>TOTAL GAJI SUDAH DIBAYARKAN (TERCATAT DI PENGELUARAN):</span>
            <span style="font-family: monospace;">Rp ${Number(m.paid_salary || 0).toLocaleString('id-ID')}</span>
          </div>
        </div>
        <div class="signatures">
          <div class="sig-box">
            <span>Penerima</span>
            <div class="sig-line"></div>
            <strong>(${m.name})</strong>
          </div>
          <div class="sig-box">
            <span>Owner / Kasir</span>
            <div class="sig-line"></div>
            <strong>(MD Garage)</strong>
          </div>
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div style={{ padding: '1.25rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header Judul */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0284c7, #2563eb)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
          }}>
            <IoBuildOutline size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: '#f8fafc' }}>
              Mekanik & Gaji Karyawan
            </h1>
            <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: 0 }}>
              Rekap gajian mingguan/bulanan (harian + bonus + komisi jasa) otomatis terhubung ke Pengeluaran Bengkel
            </p>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div style={{ display: 'flex', gap: '0.4rem', background: '#0f172a', padding: '4px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <button
            type="button"
            onClick={() => setActiveSubTab('recap')}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeSubTab === 'recap' ? '#2563eb' : 'transparent',
              color: activeSubTab === 'recap' ? '#fff' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <IoDocumentTextOutline size={16} /> Rekap & Bayar Gaji
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('manage')}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeSubTab === 'manage' ? '#2563eb' : 'transparent',
              color: activeSubTab === 'manage' ? '#fff' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <IoPeopleOutline size={16} /> Data Karyawan ({mechanics.filter(m => m.is_active).length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: REKAP & BAYAR GAJI */}
      {activeSubTab === 'recap' && (
        <div>
          {/* Filter Periode Mingguan / Bulanan */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', background: '#0f172a', padding: '3px', borderRadius: '8px', border: '1px solid #334155' }}>
                <button
                  type="button"
                  onClick={() => {
                    setPeriodMode('weekly');
                    fetchRecap('weekly', selectedMonth, weekStart, weekEnd);
                  }}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: periodMode === 'weekly' ? '#0284c7' : 'transparent',
                    color: periodMode === 'weekly' ? '#fff' : '#94a3b8',
                  }}
                >
                  Mingguan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPeriodMode('monthly');
                    fetchRecap('monthly', selectedMonth, weekStart, weekEnd);
                  }}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: periodMode === 'monthly' ? '#0284c7' : 'transparent',
                    color: periodMode === 'monthly' ? '#fff' : '#94a3b8',
                  }}
                >
                  Bulanan
                </button>
              </div>

              {periodMode === 'weekly' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <IoCalendarOutline size={18} style={{ color: '#38bdf8' }} />
                  <input
                    type="date"
                    value={weekStart}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWeekStart(val);
                      fetchRecap('weekly', selectedMonth, val, weekEnd);
                    }}
                    style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '0.4rem 0.6rem', color: '#f8fafc', fontSize: '0.82rem' }}
                  />
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>s/d</span>
                  <input
                    type="date"
                    value={weekEnd}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWeekEnd(val);
                      fetchRecap('weekly', selectedMonth, weekStart, val);
                    }}
                    style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '0.4rem 0.6rem', color: '#f8fafc', fontSize: '0.82rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const w = getCurrentWeekRange();
                      setWeekStart(w.start);
                      setWeekEnd(w.end);
                      fetchRecap('weekly', selectedMonth, w.start, w.end);
                    }}
                    style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.35)', color: '#38bdf8', borderRadius: '6px', padding: '0.4rem 0.65rem', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Minggu Ini
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <IoCalendarOutline size={18} style={{ color: '#38bdf8' }} />
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedMonth(val);
                      fetchRecap('monthly', val, weekStart, weekEnd);
                    }}
                    style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '0.45rem 0.75rem', color: '#f8fafc', fontSize: '0.85rem', fontWeight: 600 }}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleOpenManualJobModal()}
                style={{
                  background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                  color: '#fff',
                  border: 'none',
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <IoAddCircleOutline size={18} /> + Input Jasa Manual
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  background: '#1e293b',
                  color: '#f8fafc',
                  border: '1px solid #334155',
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <IoPrintOutline size={18} /> Cetak Rekap
              </button>
            </div>
          </div>

          {/* Kartu Ringkasan */}
          {recapData && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}>
              <div style={{ background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.12), rgba(15, 23, 42, 0.9))', border: '1px solid rgba(234, 179, 8, 0.35)', borderRadius: '12px', padding: '1rem' }}>
                <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Omset Jasa Periode Ini</span>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#facc15', marginTop: '0.3rem', fontFamily: 'var(--font-mono)' }}>
                  Rp {Number(recapData.total_workshop_service_omset || 0).toLocaleString('id-ID')}
                </div>
                <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>{recapData.total_workshop_service_count || 0} pekerjaan jasa</span>
              </div>

              <div style={{ background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12), rgba(15, 23, 42, 0.9))', border: '1px solid rgba(56, 189, 248, 0.35)', borderRadius: '12px', padding: '1rem' }}>
                <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Estimasi Komisi Jasa</span>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#38bdf8', marginTop: '0.3rem', fontFamily: 'var(--font-mono)' }}>
                  Rp {Number(recapData.total_mechanic_commission || 0).toLocaleString('id-ID')}
                </div>
                <span style={{ fontSize: '0.72rem', color: '#38bdf8' }}>Berdasarkan % jasa per mekanik</span>
              </div>

              <div style={{ background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(15, 23, 42, 0.9))', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '12px', padding: '1rem' }}>
                <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Gaji Sudah Dibayar (Pengeluaran)</span>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#f87171', marginTop: '0.3rem', fontFamily: 'var(--font-mono)' }}>
                  Rp {Number(recapData.total_salary_paid || 0).toLocaleString('id-ID')}
                </div>
                <span style={{ fontSize: '0.72rem', color: '#fca5a5' }}>Otomatis terhubung ke Pengeluaran Bengkel</span>
              </div>

              <div style={{ background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12), rgba(15, 23, 42, 0.9))', border: '1px solid rgba(34, 197, 94, 0.35)', borderRadius: '12px', padding: '1rem' }}>
                <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Bagian Bengkel dari Jasa</span>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#4ade80', marginTop: '0.3rem', fontFamily: 'var(--font-mono)' }}>
                  Rp {Number(recapData.total_workshop_service_profit || 0).toLocaleString('id-ID')}
                </div>
                <span style={{ fontSize: '0.72rem', color: '#4ade80' }}>Omset jasa dikurangi komisi</span>
              </div>
            </div>
          )}

          {/* Tabel Rekapitulasi per Karyawan */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#f8fafc' }}>
                Rekap Gaji & Jasa Karyawan ({recapData?.period || ''})
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                Klik "Bayar Gaji" untuk langsung mencatat pengeluaran gaji ke laporan Laba Bersih
              </span>
            </div>

            {loadingRecap ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                Menghitung rekapitulasi gaji & jasa karyawan...
              </div>
            ) : (!recapData?.mechanics || recapData.mechanics.length === 0) ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                Belum ada data karyawan atau transaksi jasa pada periode ini. Tambahkan karyawan di tab "Data Karyawan".
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border-color)', color: '#94a3b8', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '0.85rem 1rem' }}>Karyawan / Mekanik</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Gaji Harian</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Komisi %</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Motor / Jasa</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Komisi Jasa</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Sudah Dibayar</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recapData.mechanics.map((m, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#f8fafc' }}>
                          {m.name}
                          {m.phone && m.phone !== '-' && (
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 400 }}>{m.phone}</div>
                          )}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#e2e8f0' }}>
                          Rp {Number(m.daily_wage || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                          <span style={{ background: 'rgba(250, 204, 21, 0.15)', color: '#facc15', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.75rem' }}>
                            {m.total_revenue > 0 ? Math.round((m.total_commission / m.total_revenue) * 100) : (m.commission_rate ?? 50)}%
                          </span>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontWeight: 700, color: '#facc15' }}>
                          {m.total_services}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 700, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                          Rp {Number(m.total_commission || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800, color: m.paid_salary > 0 ? '#4ade80' : '#64748b', fontFamily: 'var(--font-mono)' }}>
                          Rp {Number(m.paid_salary || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {m.name !== 'Umum / Belum Dipilih' && (
                              <button
                                type="button"
                                onClick={() => handleOpenPayModal(m)}
                                style={{
                                  background: 'linear-gradient(135deg, #16a34a, #15803d)',
                                  border: 'none',
                                  color: '#fff',
                                  padding: '0.38rem 0.7rem',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  cursor: 'pointer',
                                }}
                                title="Bayar gaji & otomatis catat ke Pengeluaran Bengkel"
                              >
                                <IoWalletOutline size={14} /> Bayar Gaji
                              </button>
                            )}
                            {m.jobs && m.jobs.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedMechanicJobs(m)}
                                style={{ background: '#1e293b', border: '1px solid #334155', color: '#f8fafc', padding: '0.38rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
                              >
                                <IoEyeOutline size={14} /> Detail ({m.jobs.length})
                              </button>
                            )}
                            {m.name !== 'Umum / Belum Dipilih' && (
                              <button
                                type="button"
                                onClick={() => handlePrintSlip(m)}
                                style={{ background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.35)', color: '#38bdf8', padding: '0.38rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
                                title="Cetak Slip Gaji"
                              >
                                <IoPrintOutline size={14} /> Slip
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Riwayat Pembayaran Gaji Periode Ini */}
          {recapData?.salary_payments && recapData.salary_payments.length > 0 && (
            <div style={{ marginTop: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden' }}>
              <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <IoCheckmarkDoneCircleOutline size={18} /> Riwayat Pembayaran Gaji (Sudah Masuk Pengeluaran)
                </h4>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: '#0b1120', borderBottom: '1px solid #1e293b', color: '#94a3b8' }}>
                      <th style={{ padding: '0.65rem 1rem', textAlign: 'left' }}>Tanggal</th>
                      <th style={{ padding: '0.65rem 1rem', textAlign: 'left' }}>No Bukti</th>
                      <th style={{ padding: '0.65rem 1rem', textAlign: 'left' }}>Rincian Gaji</th>
                      <th style={{ padding: '0.65rem 1rem', textAlign: 'center' }}>Metode</th>
                      <th style={{ padding: '0.65rem 1rem', textAlign: 'right' }}>Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recapData.salary_payments.map((sp) => (
                      <tr key={sp.id} style={{ borderBottom: '1px solid #1e293b' }}>
                        <td style={{ padding: '0.65rem 1rem', color: '#cbd5e1' }}>
                          {new Date(sp.created_at).toLocaleDateString('id-ID')}
                        </td>
                        <td style={{ padding: '0.65rem 1rem', fontFamily: 'var(--font-mono)', color: '#facc15' }}>
                          {sp.invoice_number}
                        </td>
                        <td style={{ padding: '0.65rem 1rem', color: '#f8fafc' }}>
                          {sp.notes || sp.customer_name}
                        </td>
                        <td style={{ padding: '0.65rem 1rem', textAlign: 'center', color: '#94a3b8' }}>
                          {sp.payment_method}
                        </td>
                        <td style={{ padding: '0.65rem 1rem', textAlign: 'right', fontWeight: 700, color: '#f87171', fontFamily: 'var(--font-mono)' }}>
                          - Rp {Number(sp.total_amount).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: KELOLA DATA KARYAWAN / MEKANIK */}
      {activeSubTab === 'manage' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              style={{
                background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                color: '#fff',
                border: 'none',
                padding: '0.65rem 1.15rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                cursor: 'pointer',
              }}
            >
              <IoPersonAddOutline size={18} /> + Tambah Karyawan / Mekanik
            </button>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border-color)', color: '#94a3b8', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.85rem 1rem' }}>Nama Karyawan</th>
                  <th style={{ padding: '0.85rem 1rem' }}>No WhatsApp / HP</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Gaji Harian</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Komisi Jasa</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {mechanics.map((m) => (
                  <tr key={m.id} style={{ borderBottom: '1px solid #1e293b', opacity: m.is_active ? 1 : 0.6 }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#f8fafc' }}>{m.name}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#94a3b8' }}>{m.phone || '-'}</td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 700 }}>
                      Rp {Number(m.daily_wage || 0).toLocaleString('id-ID')}/hr
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <span style={{ background: 'rgba(250, 204, 21, 0.15)', color: '#facc15', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.75rem' }}>
                        {m.commission_rate ?? 50}%
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(m)}
                        style={{
                          cursor: 'pointer',
                          border: 'none',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: m.is_active ? 'rgba(74, 222, 128, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: m.is_active ? '#4ade80' : '#f87171',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: m.is_active ? '#4ade80' : '#f87171' }} />
                        {m.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenModal(m)}
                          style={{ background: '#1e293b', border: '1px solid #334155', color: '#38bdf8', borderRadius: '6px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                        >
                          <IoPencilOutline size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMechanic(m)}
                          style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', borderRadius: '6px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                        >
                          <IoTrashOutline size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT KARYAWAN */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 8, 15, 0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '14px', width: '100%', maxWidth: '430px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
                {editingMechanic ? 'Edit Data Karyawan' : 'Tambah Karyawan / Mekanik'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <IoCloseOutline size={22} />
              </button>
            </div>

            {formError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '0.65rem', borderRadius: '6px', fontSize: '0.8rem', marginBottom: '1rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Nama Karyawan / Mekanik</label>
                <input type="text" className="form-input" placeholder="Contoh: Budi" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">No WhatsApp / HP (Opsional)</label>
                <input type="text" className="form-input" placeholder="0812..." value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Gaji Harian (Rp / Hari)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    style={{ paddingLeft: '28px', fontFamily: 'var(--font-mono)' }}
                    placeholder="0"
                    value={formData.daily_wage ? formatRupiahInput(formData.daily_wage) : ''}
                    onChange={(e) => setFormData({ ...formData, daily_wage: parseRupiahInput(e.target.value) })}
                  />
                  <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#38bdf8', fontWeight: 700 }}>Rp</span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Dipakai untuk hitung gajian mingguan (Harian × Hari Kerja + Bonus).</span>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Persentase Komisi Jasa (%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="100"
                  value={formData.commission_rate}
                  onChange={(e) => setFormData({ ...formData, commission_rate: Number(e.target.value) })}
                />
                <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Isi 0 jika belum memakai sistem persentase jasa, atau misal 50 untuk 50%.</span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                  Simpan
                </button>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '0.75rem 1rem', background: '#1e293b', color: '#94a3b8', border: '1px solid #334155', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BAYAR GAJI -> OTOMATIS CATAT PENGELUARAN */}
      {payModalMech && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 8, 15, 0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '14px', width: '100%', maxWidth: '470px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#4ade80', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <IoWalletOutline size={20} /> Bayar Gaji: {payModalMech.name}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                  Otomatis tercatat sebagai Pengeluaran (Gaji Karyawan) di Riwayat & Laba Bersih
                </span>
              </div>
              <button type="button" onClick={() => setPayModalMech(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <IoCloseOutline size={22} />
              </button>
            </div>

            {payError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '0.6rem', borderRadius: '6px', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
                {payError}
              </div>
            )}

            <form onSubmit={handleSubmitPaySalary}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Jumlah Hari Kerja</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={payForm.work_days}
                    onChange={(e) => setPayForm({ ...payForm, work_days: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Gaji Harian (Rp)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      className="form-input"
                      style={{ paddingLeft: '28px', fontFamily: 'var(--font-mono)' }}
                      value={payForm.daily_wage ? formatRupiahInput(payForm.daily_wage) : ''}
                      onChange={(e) => setPayForm({ ...payForm, daily_wage: parseRupiahInput(e.target.value) })}
                    />
                    <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#38bdf8', fontWeight: 700 }}>Rp</span>
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Bonus / Tambahan (Rp)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    style={{ paddingLeft: '28px', fontFamily: 'var(--font-mono)' }}
                    placeholder="0"
                    value={payForm.bonus ? formatRupiahInput(payForm.bonus) : ''}
                    onChange={(e) => setPayForm({ ...payForm, bonus: parseRupiahInput(e.target.value) })}
                  />
                  <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#facc15', fontWeight: 700 }}>Rp</span>
                </div>
              </div>

              {Number(payModalMech.total_commission || 0) > 0 && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '8px', marginBottom: '0.85rem', cursor: 'pointer', fontSize: '0.82rem', color: '#e2e8f0' }}>
                  <input
                    type="checkbox"
                    checked={payForm.include_commission}
                    onChange={(e) => setPayForm({ ...payForm, include_commission: e.target.checked })}
                  />
                  <span>Sertakan Komisi Jasa (<strong>Rp {Number(payForm.commission_amount).toLocaleString('id-ID')}</strong>)</span>
                </label>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <label className="form-label">Metode Bayar</label>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      onClick={() => setPayForm({ ...payForm, payment_method: 'CASH' })}
                      style={{ flex: 1, padding: '0.45rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', background: payForm.payment_method === 'CASH' ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-input)', border: `1px solid ${payForm.payment_method === 'CASH' ? '#10b981' : 'var(--border-color)'}`, color: payForm.payment_method === 'CASH' ? '#34d399' : 'var(--text-muted)', cursor: 'pointer' }}
                    >
                      <IoCashOutline /> Tunai
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayForm({ ...payForm, payment_method: 'TRANSFER' })}
                      style={{ flex: 1, padding: '0.45rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', background: payForm.payment_method === 'TRANSFER' ? 'rgba(168, 85, 247, 0.2)' : 'var(--bg-input)', border: `1px solid ${payForm.payment_method === 'TRANSFER' ? '#a855f7' : 'var(--border-color)'}`, color: payForm.payment_method === 'TRANSFER' ? '#c084fc' : 'var(--text-muted)', cursor: 'pointer' }}
                    >
                      <IoCardOutline /> Transfer
                    </button>
                  </div>
                </div>
                <div>
                  <label className="form-label">Tanggal Bayar</label>
                  <input type="date" className="form-input" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Catatan (Opsional)</label>
                <input type="text" className="form-input" placeholder="Misal: Gaji minggu ke-2 / potong kasbon" value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} />
              </div>

              <div style={{ padding: '0.85rem', background: 'rgba(22, 163, 74, 0.12)', border: '1px solid rgba(34, 197, 94, 0.35)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600 }}>Total Masuk Pengeluaran:</span>
                <strong style={{ fontSize: '1.2rem', color: '#4ade80', fontFamily: 'var(--font-mono)' }}>
                  Rp {payTotal.toLocaleString('id-ID')}
                </strong>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" disabled={payLoading} style={{ flex: 1, padding: '0.75rem', background: 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                  {payLoading ? 'Menyimpan...' : 'Bayar & Catat Pengeluaran'}
                </button>
                <button type="button" onClick={() => setPayModalMech(null)} style={{ padding: '0.75rem 1rem', background: '#1e293b', color: '#94a3b8', border: '1px solid #334155', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RINCIAN PEKERJAAN MEKANIK */}
      {selectedMechanicJobs && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 8, 15, 0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '16px', width: '100%', maxWidth: '650px', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
                  Rincian Servis: {selectedMechanicJobs.name}
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  Periode {recapData?.period} • Total {selectedMechanicJobs.jobs?.length || 0} Pekerjaan
                </span>
              </div>
              <button type="button" onClick={() => setSelectedMechanicJobs(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <IoCloseOutline size={22} />
              </button>
            </div>

            <div style={{ padding: '1rem 1.25rem', overflowY: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e293b', color: '#94a3b8', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem' }}>No Nota</th>
                    <th style={{ padding: '0.5rem' }}>Motor</th>
                    <th style={{ padding: '0.5rem' }}>Jasa Servis</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Tarif</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Komisi</th>
                    <th style={{ padding: '0.5rem', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedMechanicJobs.jobs?.map((j, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '0.5rem', color: '#facc15', fontFamily: 'var(--font-mono)' }}>{j.invoice_number}</td>
                      <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>{j.vehicle_model !== '-' ? j.vehicle_model : '-'}</td>
                      <td style={{ padding: '0.5rem', fontWeight: 600, color: '#f8fafc' }}>{j.service_name}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#f8fafc' }}>
                        Rp {Number(j.subtotal).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#4ade80', fontWeight: 700 }}>
                        Rp {Number(j.commission).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                        {j.invoice_number?.startsWith('MAN-') && (
                          <button type="button" onClick={() => handleDeleteManualJob(j.id)} style={{ background: 'transparent', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', borderRadius: '4px', padding: '2px 5px', fontSize: '0.7rem', cursor: 'pointer' }}>
                            <IoTrashOutline size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid #1e293b', background: '#0b1120', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Total Komisi Jasa:</span>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#4ade80', fontFamily: 'var(--font-mono)' }}>
                  Rp {Number(selectedMechanicJobs.total_commission).toLocaleString('id-ID')}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" onClick={() => handlePrintSlip(selectedMechanicJobs)} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <IoPrintOutline size={15} /> Cetak Slip
                </button>
                <button type="button" onClick={() => setSelectedMechanicJobs(null)} style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL INPUT JASA MANUAL MEKANIK */}
      {showManualJobModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 8, 15, 0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                  <IoConstructOutline size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>Input Jasa Manual Mekanik</h3>
                  <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Catat pekerjaan jasa langsung ke rekapitulasi mekanik</span>
                </div>
              </div>
              <button type="button" onClick={() => setShowManualJobModal(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <IoCloseOutline size={22} />
              </button>
            </div>

            {manualJobError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '0.65rem', borderRadius: '6px', fontSize: '0.8rem', marginBottom: '1rem' }}>
                {manualJobError}
              </div>
            )}

            <form onSubmit={handleSubmitManualJob}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label className="form-label" style={{ margin: 0 }}>Mekanik yang Mengerjakan <span style={{ color: '#ef4444' }}>*</span></label>
                  <button type="button" onClick={() => setManualJobForm(prev => ({ ...prev, is_custom_mechanic: !prev.is_custom_mechanic }))} style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: '0.72rem', cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}>
                    {manualJobForm.is_custom_mechanic ? '← Pilih dari Daftar' : '+ Ketik Nama Manual'}
                  </button>
                </div>
                {manualJobForm.is_custom_mechanic ? (
                  <input type="text" className="form-input" placeholder="Nama mekanik..." value={manualJobForm.mechanic_name} onChange={(e) => setManualJobForm(prev => ({ ...prev, mechanic_name: e.target.value }))} required />
                ) : (
                  <select
                    className="form-input"
                    value={manualJobForm.mechanic_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__CUSTOM__') {
                        setManualJobForm(prev => ({ ...prev, is_custom_mechanic: true, mechanic_name: '', commission_rate: 50 }));
                      } else {
                        const found = mechanics.find(m => m.name === val);
                        setManualJobForm(prev => ({ ...prev, mechanic_name: val, commission_rate: found ? (found.commission_rate ?? 50) : 50 }));
                      }
                    }}
                    required
                  >
                    <option value="">-- Pilih Mekanik --</option>
                    {mechanics.filter(m => m.is_active).map(m => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                    <option value="__CUSTOM__">+ Ketik Nama Manual...</option>
                  </select>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Nama Pekerjaan Jasa <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="text" className="form-input" placeholder="Contoh: Servis CVT / Ganti Oli" value={manualJobForm.service_name} onChange={(e) => setManualJobForm(prev => ({ ...prev, service_name: e.target.value }))} required />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Tarif Jasa (Rp) <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <input type="text" inputMode="numeric" className="form-input" style={{ paddingLeft: '28px', fontFamily: 'var(--font-mono)' }} placeholder="0" value={manualJobForm.price ? formatRupiahInput(manualJobForm.price) : ''} onChange={(e) => setManualJobForm(prev => ({ ...prev, price: parseRupiahInput(e.target.value) }))} required />
                  <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: '#60a5fa', fontWeight: 700 }}>Rp</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Tanggal</label>
                  <input type="date" className="form-input" value={manualJobForm.date} onChange={(e) => setManualJobForm(prev => ({ ...prev, date: e.target.value }))} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Type Motor</label>
                  <input type="text" className="form-input" placeholder="Vario / Beat" value={manualJobForm.vehicle_model} onChange={(e) => setManualJobForm(prev => ({ ...prev, vehicle_model: e.target.value }))} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" disabled={manualJobLoading} style={{ flex: 1, padding: '0.75rem', background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                  {manualJobLoading ? 'Menyimpan...' : '+ Catat ke Rekap Jasa'}
                </button>
                <button type="button" onClick={() => setShowManualJobModal(false)} style={{ padding: '0.75rem 1rem', background: '#1e293b', color: '#94a3b8', border: '1px solid #334155', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
