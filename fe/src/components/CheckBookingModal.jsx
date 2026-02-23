import React, { useState } from 'react';
import { X, Search } from 'lucide-react';

const CheckBookingModal = ({ onClose }) => {
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!code.trim()) return;

        setLoading(true);
        setErrorMsg('');
        setResult(null);

        try {
            const response = await fetch(`/api/bookings/public/${encodeURIComponent(code.trim())}`);
            const data = await response.json();

            if (response.ok && data.data) {
                setResult(data.data);
            } else {
                setErrorMsg(data.error || 'Booking tidak ditemukan.');
            }
        } catch (error) {
            setErrorMsg('Tidak dapat terhubung ke server.');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Menunggu Konfirmasi': return '#f59e0b';
            case 'Booking': return '#3b82f6';
            case 'Aktif': return '#10b981';
            case 'Selesai': return '#8b5cf6';
            case 'Ditolak':
            case 'Dibatalkan': return '#ef4444';
            default: return 'var(--text-muted)';
        }
    };

    return (
        <div className="modal-overlay" style={{ zIndex: 200 }}>
            <div className="modal-content" style={{ maxWidth: '500px', width: '90%' }}>
                <button className="modal-close" onClick={onClose}><X size={24} /></button>

                <h2 style={{ marginBottom: '1rem', textAlign: 'center' }}>Cek Status <span className="heading-gradient">Booking</span></h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
                    Masukkan kode booking yang Anda peroleh saat selesai memesan.
                </p>

                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    <input
                        type="text"
                        placeholder="Contoh: SHR-20260221-001"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        style={{ flex: 1, marginBottom: 0 }}
                        required
                    />
                    <button type="submit" className="btn-solid" disabled={loading} style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Search size={20} />
                    </button>
                </form>

                {errorMsg && (
                    <div style={{ color: '#ef4444', textAlign: 'center', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }}>
                        {errorMsg}
                    </div>
                )}

                {loading && <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Mencari data...</div>}

                {result && (
                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Status Pesanan</span>
                            <span style={{ fontWeight: 800, padding: '4px 10px', borderRadius: '20px', fontSize: '0.85rem', backgroundColor: getStatusColor(result.status) === '#f59e0b' ? 'rgba(245,158,11,0.2)' : getStatusColor(result.status) === '#10b981' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)', color: getStatusColor(result.status) }}>
                                {result.status}
                            </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
                            <div>
                                <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Nama Pemesan</div>
                                <div style={{ fontWeight: 600 }}>{result.customer_name}</div>
                            </div>
                            <div>
                                <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Total Harga</div>
                                <div style={{ fontWeight: 600, color: 'var(--primary-color)' }}>Rp {result.total_price?.toLocaleString('id-ID')}</div>
                            </div>
                        </div>

                        <div style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Waktu Sewa ({result.total_days} Hari)</div>
                            <div style={{ fontWeight: 600 }}>
                                {new Date(result.start_datetime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })} s/d {new Date(result.end_datetime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                            </div>
                        </div>

                        <div style={{ fontSize: '0.9rem' }}>
                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Rincian Barang</div>
                            <div style={{ fontWeight: 600, lineHeight: '1.4' }}>{result.unit_names?.split(',').map((name, i) => <div key={i}>• {name.trim()}</div>)}</div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CheckBookingModal;
