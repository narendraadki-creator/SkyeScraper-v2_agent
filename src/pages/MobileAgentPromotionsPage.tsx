import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { RoleBasedBottomNavigation } from '../components/mobile/RoleBasedBottomNavigation';
import { Star, TrendingUp, Gift, Percent, ArrowLeft } from 'lucide-react';
import { promotionService } from '../services/promotionService';
import type { Promotion } from '../types/promotion';

export const MobileAgentPromotionsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams(location.search);
        const projectId = params.get('projectId') || undefined;
        const { promotions } = await promotionService.listAgentPromotions(projectId ? { project_id: projectId } : undefined);
        setPromotions(promotions);
      } catch (e: any) {
        console.error('Failed to load promotions:', e);
        setError(e?.message || 'Failed to load promotions');
      } finally {
        setLoading(false);
      }
    })();
  }, [location.search]);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F5F5F5',
      paddingBottom: '80px',
      fontFamily: 'Montserrat, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #016A5D 0%, #014D43 100%)',
        padding: '20px',
        color: 'white',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <button
            onClick={() => navigate('/mobile/agent')}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              borderRadius: '8px',
              padding: '8px',
              marginRight: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ArrowLeft size={20} color="white" />
          </button>
          <div>
            <h1 style={{
              fontSize: '24px',
              fontWeight: '700',
              margin: 0,
              fontFamily: 'Montserrat, sans-serif'
            }}>
              Promotions
            </h1>
            <p style={{
              fontSize: '14px',
              margin: '4px 0 0 0',
              opacity: 0.9,
              fontFamily: 'Montserrat, sans-serif'
            }}>
              Exclusive offers and deals
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '20px' }}>
        {loading && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '24px',
            border: '1px solid rgba(1, 106, 93, 0.1)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            textAlign: 'center'
          }}>
            <p style={{ fontSize: '16px', color: '#777777', margin: 0 }}>Loading promotions...</p>
          </div>
        )}

        {error && !loading && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '24px',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            boxShadow: '0 4px 20px rgba(239, 68, 68, 0.1)'
          }}>
            <p style={{ fontSize: '16px', color: '#EF4444', margin: 0 }}>{error}</p>
          </div>
        )}

        {!loading && !error && promotions.length === 0 && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '24px',
            border: '1px solid rgba(1, 106, 93, 0.1)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            textAlign: 'center'
          }}>
            <Star size={48} color="#CBA135" style={{ marginBottom: '16px' }} />
            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#333333', marginBottom: '12px' }}>
              No active promotions right now
            </h2>
            <p style={{ fontSize: '16px', color: '#777777' }}>
              Check back later for new offers from developers.
            </p>
            {new URLSearchParams(location.search).get('projectId') && (
              <div style={{ marginTop: 12 }}>
                <button
                  onClick={() => navigate('/mobile/agent/promotion')}
                  style={{
                    backgroundColor: '#016A5D',
                    color: 'white',
                    border: 'none',
                    borderRadius: 8,
                    padding: '10px 14px',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  View all promotions
                </button>
              </div>
            )}
          </div>
        )}

        {!loading && !error && promotions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {promotions.map((p) => (
              <button key={p.id}
                onClick={() => navigate(`/mobile/agent/promotion/${p.id}`)}
                style={{
                  textAlign: 'left',
                  backgroundColor: 'white',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid rgba(1, 106, 93, 0.1)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', color: '#016A5D', fontWeight: 600 }}>
                      {p.project?.name || 'All Properties'}
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginTop: '4px' }}>
                      {p.title}
                    </div>
                  </div>
                  <Percent size={20} color="#CBA135" />
                </div>
                {p.description && (
                  <div style={{ fontSize: '14px', color: '#6B7280', marginTop: '8px' }}>
                    {p.description}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                  {p.discount_percentage != null && (
                    <span style={{
                      fontSize: '12px',
                      color: '#016A5D',
                      backgroundColor: 'rgba(1,106,93,0.08)',
                      padding: '6px 10px',
                      borderRadius: '9999px',
                      border: '1px solid rgba(1,106,93,0.15)'
                    }}>
                      {p.discount_percentage}% OFF
                    </span>
                  )}
                  <span style={{ fontSize: '12px', color: '#6B7280' }}>
                    Valid {p.start_date} - {p.end_date}
                  </span>
                </div>
                <div style={{ marginTop: '12px', fontSize: '12px', color: '#016A5D', fontWeight: 600 }}>
                  View Details
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Role-Based Bottom Navigation */}
      <RoleBasedBottomNavigation />
    </div>
  );
};
