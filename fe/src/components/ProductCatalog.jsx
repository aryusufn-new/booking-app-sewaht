import React, { useState, useEffect } from 'react';
import BookingModal from './BookingModal';

const ProductCatalog = () => {
    const [hts, setHts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Date states
    const getTomorrowOffset = () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 16);
    };
    const getNowOffset = () => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 16);
    };

    const [startDate, setStartDate] = useState(getNowOffset());
    const [endDate, setEndDate] = useState(getTomorrowOffset());
    const [dateError, setDateError] = useState('');
    const [isDateModalOpen, setIsDateModalOpen] = useState(true);
    const [isDateSet, setIsDateSet] = useState(false);

    // Cart states
    const [cart, setCart] = useState({}); // { unit_id: { ...unitInfo, quantity } }
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);

    const fetchAvailability = async (start, end) => {
        setLoading(true);
        setError(null);
        setDateError('');

        const startDt = new Date(start);
        const endDt = new Date(end);
        const nowDt = new Date();
        nowDt.setMinutes(nowDt.getMinutes() - 15); // Allow 15 minutes leeway

        if (startDt < nowDt) {
            setDateError('Waktu mulai tidak boleh menggunakan waktu yang sudah lewat.');
            setHts([]);
            setLoading(false);
            return;
        }

        if (startDt >= endDt) {
            setDateError('Waktu selesai harus setelah waktu mulai.');
            setHts([]);
            setLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/availability', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ start_datetime: startDt.toISOString(), end_datetime: endDt.toISOString() })
            });

            const data = await res.json();
            if (res.ok && data.message === 'success') {
                setHts(data.data);
                // Adjust cart if stock became lower than cart quantity
                setCart(prevCart => {
                    const newCart = { ...prevCart };
                    let cartChanged = false;
                    data.data.forEach(unit => {
                        if (newCart[unit.id] && newCart[unit.id].quantity > unit.available_stock) {
                            newCart[unit.id].quantity = unit.available_stock;
                            cartChanged = true;
                            if (newCart[unit.id].quantity === 0) delete newCart[unit.id];
                        }
                    });
                    return cartChanged ? newCart : prevCart;
                });
            } else {
                setError(data.error || 'Failed to fetch catalog');
            }
        } catch (err) {
            setError('Gagal menghubungi server.');
        }
        setLoading(false);
    };

    useEffect(() => {
        if (isDateSet) {
            fetchAvailability(startDate, endDate);
        }
    }, [startDate, endDate, isDateSet]);

    const handleConfirmDate = () => {
        const startDt = new Date(startDate);
        const endDt = new Date(endDate);
        const nowDt = new Date();
        nowDt.setMinutes(nowDt.getMinutes() - 15);

        if (startDt < nowDt) {
            setDateError('Waktu mulai tidak boleh menggunakan waktu yang sudah lewat.');
            return;
        }

        if (startDt >= endDt) {
            setDateError('Waktu selesai harus setelah waktu mulai.');
            return;
        }

        setDateError('');
        setIsDateSet(true);
        setIsDateModalOpen(false);
    };

    const handleAddToCart = (ht) => {
        setCart(prev => {
            const currentQty = prev[ht.id]?.quantity || 0;
            if (currentQty >= ht.available_stock) return prev; // Block if max stock reached

            return {
                ...prev,
                [ht.id]: {
                    id: ht.id,
                    name: ht.name,
                    price_per_day: ht.price_per_day,
                    available_stock: ht.available_stock,
                    quantity: currentQty + 1
                }
            };
        });
    };

    const handleRemoveFromCart = (htId) => {
        setCart(prev => {
            const currentQty = prev[htId]?.quantity || 0;
            if (currentQty <= 1) {
                const newCart = { ...prev };
                delete newCart[htId];
                return newCart;
            }
            return {
                ...prev,
                [htId]: {
                    ...prev[htId],
                    quantity: currentQty - 1
                }
            };
        });
    };

    const totalCartItems = Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);

    // Calculate Days
    let days = 1;
    if (startDate && endDate) {
        const startDt = new Date(startDate);
        const endDt = new Date(endDate);
        if (endDt > startDt) {
            const diffMs = endDt - startDt;
            days = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) || 1;
        }
    }

    const totalGrandPrice = Object.values(cart).reduce((sum, item) => sum + (item.price_per_day * item.quantity * days), 0);

    return (
        <section id="catalog" style={{ padding: '5rem 2rem', paddingBottom: totalCartItems > 0 ? '8rem' : '5rem', maxWidth: '1200px', margin: '0 auto', position: 'relative' }}>
            <h2 style={{ fontSize: '2.5rem', textAlign: 'center', marginBottom: '1rem', color: 'var(--text-main)' }}>
                Sewa Mudah, <span className="heading-gradient">Cek Stok Langsung</span>
            </h2>

            {/* Date Selection Info Bar */}
            {!isDateModalOpen && isDateSet && (
                <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '3rem', display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--primary-color)' }}>
                    <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '4px' }}>Waktu Sewa Aktif</div>
                        <div style={{ fontWeight: 600, fontSize: '1.2rem', color: 'white' }}>
                            {new Date(startDate).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} - {new Date(endDate).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </div>
                    </div>
                    <button className="btn-solid" onClick={() => setIsDateModalOpen(true)}>Ubah Tanggal</button>
                </div>
            )}

            {isDateModalOpen && (
                <div className="modal-overlay" style={{ zIndex: 100 }}>
                    <div className="modal-content" style={{ maxWidth: '500px', width: '90%' }}>
                        <h2 style={{ marginBottom: '1rem', textAlign: 'center' }}>Langkah 1: Waktu Sewa</h2>
                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>Pilih kapan Anda akan mengambil dan mengembalikan unit HT.</p>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Waktu Pengambilan</label>
                            <input type="datetime-local" value={startDate} onChange={(e) => { setStartDate(e.target.value); setDateError(''); }} style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }} />
                        </div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Waktu Pengembalian</label>
                            <input type="datetime-local" value={endDate} onChange={(e) => { setEndDate(e.target.value); setDateError(''); }} style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }} />
                        </div>

                        {dateError && <div style={{ color: '#ef4444', textAlign: 'center', fontWeight: 'bold', marginBottom: '1rem', background: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem', borderRadius: '4px' }}>{dateError}</div>}

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            {isDateSet && (
                                <button onClick={() => { setIsDateModalOpen(false); setDateError(''); }} style={{ flex: 1, padding: '1rem', background: '#374151', color: 'white', borderRadius: '8px', border: 'none', fontWeight: 600, cursor: 'pointer' }}>Batal</button>
                            )}
                            <button className="btn-solid" onClick={handleConfirmDate} style={{ flex: 2, padding: '1rem', fontSize: '1.1rem' }}>{isDateSet ? 'Terapkan Perubahan' : 'Lanjut Cek Ketersediaan'}</button>
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>Sinkronisasi stok langsung...</div>
            ) : error ? (
                <div style={{ textAlign: 'center', color: 'red' }}>Error: {error}</div>
            ) : !isDateSet ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Silakan selesaikan Langkah 1 (Pilih Waktu Sewa) di atas.</div>
            ) : hts.length === 0 ? (
                <div style={{ textAlign: 'center' }}>Silakan sesuaikan tanggal untuk melihat ketersediaan.</div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                    {hts.map(ht => {
                        const cartItem = cart[ht.id];
                        const qtyInCart = cartItem ? cartItem.quantity : 0;
                        const isOutOfStock = ht.available_stock <= 0;

                        return (
                            <div key={ht.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                                <div style={{
                                    aspectRatio: '1 / 1',
                                    width: '100%',
                                    borderRadius: '12px',
                                    overflow: 'hidden',
                                    marginBottom: '1rem',
                                    background: '#000',
                                    position: 'relative' // Added for absolute positioning of out-of-stock overlay
                                }}>
                                    <img src={ht.image_url} alt={ht.name} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isOutOfStock ? 0.3 : 1 }} />
                                    {isOutOfStock && <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: '#dc2626', color: 'white', padding: '8px 16px', fontWeight: 'bold', borderRadius: '4px', zIndex: 2 }}>Habis</div>}
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <span style={{ color: 'var(--text-main)', fontSize: '0.85rem', fontWeight: 600, background: isOutOfStock ? 'rgba(220, 38, 38, 0.2)' : 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: '4px' }}>
                                        Sisa Stok: <span style={{ color: isOutOfStock ? '#ef4444' : '#10b981' }}>{ht.available_stock} Unit</span>
                                    </span>
                                </div>

                                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{ht.name}</h3>
                                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.5' }}>
                                    {ht.description}
                                </p>

                                <div style={{ marginTop: 'auto', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                                            Rp {ht.price_per_day.toLocaleString('id-ID')}
                                        </span>
                                    </div>

                                    {!isOutOfStock ? (
                                        qtyInCart > 0 ? (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '20px', padding: '4px' }}>
                                                <button onClick={() => handleRemoveFromCart(ht.id)} style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#374151', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>-</button>
                                                <span style={{ fontWeight: 'bold' }}>{qtyInCart}</span>
                                                <button onClick={() => handleAddToCart(ht)} disabled={qtyInCart >= ht.available_stock} style={{ width: '32px', height: '32px', borderRadius: '50%', background: qtyInCart >= ht.available_stock ? '#4b5563' : 'var(--primary-color)', color: 'white', border: 'none', cursor: qtyInCart >= ht.available_stock ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>+</button>
                                            </div>
                                        ) : (
                                            <button className="btn-solid" onClick={() => handleAddToCart(ht)}>Tambah</button>
                                        )
                                    ) : (
                                        <button disabled style={{ background: '#374151', padding: '0.75rem 1.5rem', color: '#9ca3af', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'not-allowed' }}>Habis</button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Floating Checkout Bar */}
            {totalCartItems > 0 && !dateError && !showCheckoutModal && (
                <div style={{
                    position: 'fixed', bottom: 0, left: 0, right: 0, padding: '1rem',
                    background: 'rgba(13, 15, 20, 0.95)', borderTop: '1px solid var(--primary-color)',
                    zIndex: 90, display: 'flex', justifyContent: 'center', boxShadow: '0 -10px 40px rgba(0,0,0,0.5)'
                }}>
                    <div style={{ maxWidth: '1200px', width: '100%', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>{totalCartItems} HT Terpilih ({days} Hari)</div>
                            <div style={{ color: 'var(--primary-color)', fontWeight: 800, fontSize: '1.25rem' }}>Total: Rp {totalGrandPrice.toLocaleString('id-ID')}</div>
                        </div>
                        <button className="btn-solid" onClick={() => setShowCheckoutModal(true)} style={{ padding: '0.75rem 1.5rem', fontSize: '1rem', flex: '1 1 auto', textAlign: 'center', minWidth: '200px' }}>
                            Selesaikan Booking
                        </button>
                    </div>
                </div>
            )}

            {showCheckoutModal && (
                <BookingModal
                    cart={cart}
                    startDate={startDate}
                    endDate={endDate}
                    days={days}
                    totalPrice={totalGrandPrice}
                    onClose={() => setShowCheckoutModal(false)}
                    onSuccess={() => {
                        setShowCheckoutModal(false);
                        setCart({});
                        fetchAvailability(startDate, endDate); // refresh stock
                    }}
                />
            )}
        </section>
    );
};

export default ProductCatalog;
