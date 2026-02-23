import React, { useState } from 'react';
import { X, CheckCircle } from 'lucide-react';

const BookingModal = ({ cart, startDate, endDate, days, totalPrice, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        name: '',
        instagram: '',
        phone: '',
        address: ''
    });
    const [ktpImage, setKtpImage] = useState(null);
    const [bookingCode, setBookingCode] = useState('');
    const [status, setStatus] = useState('idle'); // idle, submitting, success, error
    const [errorMsg, setErrorMsg] = useState('');
    const [step, setStep] = useState(1); // 1 = Ringkasan, 2 = Form

    const cartItems = Object.values(cart);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        setKtpImage(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (totalPrice <= 0 || cartItems.length === 0) {
            setErrorMsg('Keranjang belanja kosong atau total harga tidak valid.');
            return;
        }

        if (!ktpImage) {
            setErrorMsg('Wajib mengunggah foto KTP/SIM asli untuk jaminan.');
            setStatus('error');
            return;
        }

        setStatus('submitting');
        setErrorMsg('');

        const payload = new FormData();
        payload.append('customer_name', formData.name);
        payload.append('instagram', formData.instagram || '');
        payload.append('customer_phone', formData.phone);
        payload.append('address', formData.address);
        payload.append('start_datetime', new Date(startDate).toISOString());
        payload.append('end_datetime', new Date(endDate).toISOString());
        payload.append('ktp_image', ktpImage);

        // Serialize cart items
        const itemsToBook = cartItems.map(item => ({
            unit_id: item.id,
            quantity: item.quantity
        }));
        payload.append('items', JSON.stringify(itemsToBook));

        try {
            const response = await fetch('/api/bookings', {
                method: 'POST',
                body: payload
            });

            const data = await response.json();

            if (response.ok) {
                setBookingCode(data.booking_code);
                setStatus('success');
            } else {
                setStatus('error');
                setErrorMsg(data.error || 'Terjadi kesalahan sistem.');
            }
        } catch (error) {
            setStatus('error');
            setErrorMsg('Tidak dapat terhubung ke server.');
        }
    };

    if (status === 'success') {
        const startStr = new Date(startDate).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
        const endStr = new Date(endDate).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });

        return (
            <div className="modal-overlay">
                <div className="modal-content" style={{ maxWidth: '600px', padding: '2.5rem' }}>
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto 1rem', display: 'block' }} />
                        <h2 style={{ color: '#10b981', marginBottom: '0.5rem' }}>Pemesanan Sukses!</h2>
                        <p style={{ color: 'var(--text-muted)' }}>Silakan screenshot / simpan nota ini sebagai bukti.</p>
                    </div>

                    <div style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px dashed var(--border-color)',
                        padding: '1.5rem',
                        borderRadius: '8px',
                        marginBottom: '2rem'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Kode Booking</span>
                            <span style={{ fontWeight: 800, color: 'var(--primary-color)', fontSize: '1.2rem', letterSpacing: '1px' }}>{bookingCode}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Nama Pemesan</div>
                                <div style={{ fontWeight: 600 }}>{formData.name}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No. Handphone</div>
                                <div style={{ fontWeight: 600 }}>{formData.phone}</div>
                            </div>
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Waktu Sewa ({days} Hari)</div>
                            <div style={{ fontWeight: 600 }}>{startStr} - {endStr}</div>
                        </div>

                        <div style={{ paddingBottom: '1rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Rincian Unit</div>
                            {cartItems.map((item, idx) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontWeight: 600 }}>
                                    <span>{item.quantity}x {item.name}</span>
                                    <span>Rp {(item.quantity * item.price_per_day * days).toLocaleString('id-ID')}</span>
                                </div>
                            ))}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 800 }}>
                            <span>Total Harga</span>
                            <span style={{ color: 'var(--primary-color)' }}>Rp {totalPrice.toLocaleString('id-ID')}</span>
                        </div>
                    </div>

                    <div style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
                        Tunjukkan nota ini dan serahkan asli KTP / Kartu Pelajar saat pengambilan unit.
                    </div>

                    <button className="btn-solid" onClick={onSuccess} style={{ width: '100%' }}>
                        Selesai & Tutup
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-overlay" style={{ zIndex: 100 }}>
            <div className="modal-content" style={{ maxHeight: '90vh', overflowY: 'auto', maxWidth: '600px', width: '90%' }}>
                <button className="modal-close" onClick={onClose}><X size={24} /></button>

                <h2 style={{ marginBottom: '0.5rem', textAlign: 'center' }}>
                    {step === 1 ? 'Ringkasan Pesanan' : 'Lengkapi Biodata Penyewa'}
                </h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem', textAlign: 'center' }}>
                    {step === 1 ? 'Pastikan unit dan durasi sewa yang dipilih sudah benar.' : 'Mohon isi data asli sesuai identitas yang diunggah.'}
                </p>

                {step === 1 && (
                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>Durasi Sewa: {days} Hari</div>

                        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem 0' }}>
                            {cartItems.map((item, idx) => (
                                <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                                    <span>{item.quantity}x {item.name}</span>
                                    <span style={{ fontWeight: 'bold' }}>Rp {(item.quantity * item.price_per_day * days).toLocaleString('id-ID')}</span>
                                </li>
                            ))}
                        </ul>

                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', fontWeight: 800 }}>
                            <span>Total Harga:</span>
                            <span style={{ color: 'var(--primary-color)' }}>Rp {totalPrice.toLocaleString('id-ID')}</span>
                        </div>

                        <button className="btn-solid" onClick={() => setStep(2)} style={{ width: '100%', padding: '1rem', marginTop: '2rem', fontSize: '1.1rem' }}>
                            Lanjut Isi Biodata
                        </button>
                    </div>
                )}

                {step === 2 && (
                    <div>
                        <form onSubmit={handleSubmit}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                                <div style={{ flex: '1 1 200px' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Nama Lengkap (Sesuai ID)</label>
                                    <input
                                        type="text"
                                        name="name"
                                        required
                                        value={formData.name}
                                        onChange={handleChange}
                                        style={{ width: '100%' }}
                                    />
                                </div>
                                <div style={{ flex: '1 1 200px' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Username Instagram / Sosmed</label>
                                    <input
                                        type="text"
                                        name="instagram"
                                        placeholder="@username"
                                        value={formData.instagram}
                                        onChange={handleChange}
                                        style={{ width: '100%' }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                                <div style={{ flex: '1 1 200px' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Nomor WhatsApp</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        required
                                        value={formData.phone}
                                        onChange={handleChange}
                                        style={{ width: '100%' }}
                                    />
                                </div>
                                <div style={{ flex: '1 1 200px' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Foto Fisik KTP/SIM Asli</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        required
                                        onChange={handleFileChange}
                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                                    />
                                </div>
                            </div>

                            <div style={{ marginBottom: '2rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Alamat Domisili Sekarang</label>
                                <textarea
                                    name="address"
                                    required
                                    rows="3"
                                    value={formData.address}
                                    onChange={handleChange}
                                    style={{ width: '100%', fontFamily: 'inherit' }}
                                />
                            </div>

                            {status === 'error' && (
                                <div style={{ color: '#ef4444', marginBottom: '1.5rem', fontWeight: 600, padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }}>
                                    {errorMsg}
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button type="button" onClick={() => setStep(1)} style={{ flex: 1, padding: '1rem', background: '#374151', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>
                                    Kembali
                                </button>
                                <button
                                    type="submit"
                                    className="btn-solid"
                                    style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', opacity: status === 'submitting' ? 0.7 : 1 }}
                                    disabled={status === 'submitting'}
                                >
                                    {status === 'submitting' ? 'Memproses Pesanan...' : 'Kirim Pemesanan Sekarang'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookingModal;
