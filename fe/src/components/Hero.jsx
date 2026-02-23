import React from 'react';
import { Radio } from 'lucide-react';

const Hero = () => {
    const scrollToCatalog = () => {
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <section className="hero-section" style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: '2rem',
            overflow: 'hidden'
        }}>
            {/* Background Glow */}
            <div style={{
                position: 'absolute',
                top: '20%',
                left: '10%',
                width: '400px',
                height: '400px',
                background: 'radial-gradient(circle, rgba(0,240,255,0.15) 0%, rgba(0,0,0,0) 70%)',
                filter: 'blur(40px)',
                zIndex: 0
            }}></div>
            <div style={{
                position: 'absolute',
                bottom: '10%',
                right: '10%',
                width: '500px',
                height: '500px',
                background: 'radial-gradient(circle, rgba(112,0,255,0.15) 0%, rgba(0,0,0,0) 70%)',
                filter: 'blur(60px)',
                zIndex: 0
            }}></div>

            <div className="animate-fade-in" style={{
                textAlign: 'center',
                zIndex: 1,
                maxWidth: '800px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                    <Radio size={48} color="var(--primary-color)" />
                </div>
                <h1 className="heading-gradient" style={{
                    fontSize: 'clamp(3rem, 8vw, 5rem)',
                    lineHeight: 1.1,
                    marginBottom: '1rem'
                }}>
                    Sewa HT Kediri Raya<br />Event Lancar Terkendali.
                </h1>
                <p style={{
                    fontSize: '1.25rem',
                    color: 'var(--text-muted)',
                    marginBottom: '2.5rem',
                    maxWidth: '600px',
                    margin: '0 auto 2.5rem'
                }}>
                    Kami menyediakan Walkie Talkie profesional jangkauan luas untuk memastikan komunikasi event Anda tanpa hambatan di wilayah Kediri dan sekitarnya.
                </p>
                <button className="btn-neon" onClick={scrollToCatalog}>
                    Lihat Katalog
                </button>
            </div>
        </section>
    );
};

export default Hero;
