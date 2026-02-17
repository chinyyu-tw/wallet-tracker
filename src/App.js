import React, { useState, useEffect, useCallback, useMemo } from 'react';

// CoinGecko API
const COINGECKO_API = 'https://api.coingecko.com/api/v3';

const STABLECOINS = ['usdt', 'usdc', 'dai', 'busd', 'tusd', 'usdp', 'frax', 'lusd', 'usdd', 'gusd'];

// Default token list - user can add more
const DEFAULT_TOKENS = [
  { id: 'tether', symbol: 'USDT', name: 'Tether', source: 'coingecko' },
  { id: 'usd-coin', symbol: 'USDC', name: 'USDC', source: 'coingecko' },
  { id: 'mythos', symbol: 'MYTH', name: 'Mythos', source: 'coingecko' },
  { id: 'b3-coin', symbol: 'B3', name: 'B3', source: 'coingecko' },
  { id: 'weth', symbol: 'WETH', name: 'Wrapped Ether', source: 'coingecko' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', source: 'coingecko' },
  { id: 'sire', symbol: 'SIRE', name: 'Sire', source: 'coingecko' },
  { id: 'neuron', symbol: 'NRN', name: 'Neuron', source: 'coingecko' },
  { id: 'binance-peg-busd', symbol: 'BUSD', name: 'Binance-Peg BUSD', source: 'coingecko' },
];

// Additional popular coins for search
const POPULAR_COINS = [
  ...DEFAULT_TOKENS,
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', source: 'coingecko' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', source: 'coingecko' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', source: 'coingecko' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', source: 'coingecko' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', source: 'coingecko' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', source: 'coingecko' },
  { id: 'arbitrum', symbol: 'ARB', name: 'Arbitrum', source: 'coingecko' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', source: 'coingecko' },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink', source: 'coingecko' },
  { id: 'uniswap', symbol: 'UNI', name: 'Uniswap', source: 'coingecko' },
];

export default function WalletTracker() {
  // Custom tokens list (user can add more)
  const [customTokens, setCustomTokens] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_tokens');
    return saved ? JSON.parse(saved) : [];
  });

  // Merge default + custom tokens
  const allTokens = useMemo(() => {
    const merged = [...DEFAULT_TOKENS];
    customTokens.forEach(token => {
      if (!merged.find(t => t.id === token.id)) {
        merged.push(token);
      }
    });
    return merged;
  }, [customTokens]);

  const [wallets, setWallets] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_data');
    return saved ? JSON.parse(saved) : [
      {
        id: '1',
        name: 'Wallet 1',
        shortId: 'Feb2',
        chain: 'Ethereum',
        enabled: true,
        assets: [
          { coinId: 'ethereum', symbol: 'ETH', name: 'Ethereum', amount: 2.5, source: 'coingecko' },
          { coinId: 'usd-coin', symbol: 'USDC', name: 'USDC', amount: 1500, source: 'coingecko' },
        ]
      },
      {
        id: '2',
        name: 'Wallet 2',
        shortId: 'D69',
        chain: 'Multichain',
        enabled: true,
        assets: [
          { coinId: 'ethereum', symbol: 'ETH', name: 'Ethereum', amount: 1.2, chainLabel: 'Eth', source: 'coingecko' },
          { coinId: 'tether', symbol: 'USDT', name: 'Tether', amount: 3000, chainLabel: 'Eth', source: 'coingecko' },
          { coinId: 'usd-coin', symbol: 'USDC', name: 'USDC', amount: 2500, chainLabel: 'Arb', source: 'coingecko' },
        ]
      },
      {
        id: '3',
        name: 'Wallet 3',
        shortId: 'JfQ',
        chain: 'Solana',
        enabled: true,
        assets: [
          { coinId: 'usd-coin', symbol: 'USDC', name: 'USDC', amount: 800, source: 'coingecko' },
        ]
      },
    ];
  });

  const [otherHoldings, setOtherHoldings] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_other');
    return saved ? JSON.parse(saved) : [
      { id: 'wlfi', symbol: 'WLFI', name: 'WLFI', amount: 10000, manualPrice: 0.015 },
      { id: 'ethos', symbol: 'Ethos', name: 'Ethos', amount: 500, manualPrice: 2.5 },
    ];
  });

  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_goals');
    return saved ? JSON.parse(saved) : [
      { id: '1', name: 'SHORT TERM GOAL', target: 50000, color: '#ff6b9d' },
      { id: '2', name: 'LONG TERM GOAL', target: 150000, color: '#4ade80' },
    ];
  });

  const [prices, setPrices] = useState({});
  const [privacyMode, setPrivacyMode] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [refreshInterval, setRefreshInterval] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_interval');
    return saved ? parseInt(saved) : 7200; // 2 hours default
  });
  const [minBalance, setMinBalance] = useState(() => {
    const saved = localStorage.getItem('wallet_tracker_min');
    return saved ? parseFloat(saved) : 1;
  });
  const [loading, setLoading] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addTarget, setAddTarget] = useState(null); // 'wallet', 'asset', 'other', 'goal'
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [isPinned, setIsPinned] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('wallet_tracker_data', JSON.stringify(wallets));
  }, [wallets]);

  useEffect(() => {
    localStorage.setItem('wallet_tracker_other', JSON.stringify(otherHoldings));
  }, [otherHoldings]);

  useEffect(() => {
    localStorage.setItem('wallet_tracker_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('wallet_tracker_interval', refreshInterval.toString());
  }, [refreshInterval]);

  useEffect(() => {
    localStorage.setItem('wallet_tracker_min', minBalance.toString());
  }, [minBalance]);

  useEffect(() => {
    localStorage.setItem('wallet_tracker_tokens', JSON.stringify(customTokens));
  }, [customTokens]);

  // Fetch prices
  const fetchPrices = useCallback(async () => {
    const allCoinIds = [
      ...new Set(wallets.flatMap(w => w.assets.map(a => a.coinId)))
    ];
    
    if (allCoinIds.length === 0) {
      setLastUpdate(new Date());
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(
        `${COINGECKO_API}/simple/price?ids=${allCoinIds.join(',')}&vs_currencies=usd`
      );
      const data = await response.json();
      setPrices(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to fetch prices:', error);
      // Mock fallback
      const mockPrices = {};
      allCoinIds.forEach(id => {
        mockPrices[id] = {
          usd: id === 'bitcoin' ? 97500 : 
               id === 'ethereum' ? 3400 : 
               id === 'solana' ? 195 :
               id === 'tether' || id === 'usd-coin' ? 1 :
               Math.random() * 100
        };
      });
      setPrices(mockPrices);
      setLastUpdate(new Date());
    }
    setLoading(false);
  }, [wallets]);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [fetchPrices, refreshInterval]);

  // Search coins
  const searchCoins = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const response = await fetch(`${COINGECKO_API}/search?query=${query}`);
      const data = await response.json();
      setSearchResults(data.coins?.slice(0, 8) || []);
    } catch (error) {
      const filtered = POPULAR_COINS.filter(c => 
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.symbol.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
    }
  };

  // Calculations
  const calculations = useMemo(() => {
    let totalValue = 0;
    let stableValue = 0;

    // Wallet assets
    wallets.filter(w => w.enabled).forEach(wallet => {
      wallet.assets.forEach(asset => {
        const price = prices[asset.coinId]?.usd || 0;
        const value = asset.amount * price;
        if (value >= minBalance) {
          totalValue += value;
          if (STABLECOINS.includes(asset.symbol.toLowerCase())) {
            stableValue += value;
          }
        }
      });
    });

    // Other holdings
    otherHoldings.forEach(holding => {
      const value = holding.amount * (holding.manualPrice || 0);
      if (value >= minBalance) {
        totalValue += value;
      }
    });

    const stablePercentage = totalValue > 0 ? (stableValue / totalValue) * 100 : 0;
    
    // Get ETH and BTC totals
    let ethTotal = 0;
    let btcTotal = 0;
    wallets.filter(w => w.enabled).forEach(wallet => {
      wallet.assets.forEach(asset => {
        if (asset.coinId === 'ethereum') ethTotal += asset.amount;
        if (asset.coinId === 'bitcoin') btcTotal += asset.amount;
      });
    });

    return { totalValue, stableValue, stablePercentage, ethTotal, btcTotal };
  }, [wallets, otherHoldings, prices, minBalance]);

  // Format helpers
  const formatValue = (value, decimals = 2) => {
    if (privacyMode) return '*****';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(value);
  };

  const formatAmount = (amount) => {
    if (privacyMode) return '*****';
    if (amount >= 1000000) return `${(amount / 1000000).toFixed(2)}M`;
    if (amount >= 1000) return `${(amount / 1000).toFixed(2)}K`;
    return amount.toLocaleString(undefined, { maximumFractionDigits: 4 });
  };

  const formatPercent = (value) => {
    if (privacyMode) return '*****';
    return `${value.toFixed(1)}%`;
  };

  const formatIntervalText = (seconds) => {
    if (seconds >= 3600) return `every ${seconds / 3600} hr`;
    if (seconds >= 60) return `every ${seconds / 60} min`;
    return `every ${seconds}s`;
  };

  // Wallet value calculator
  const getWalletTotal = (wallet) => {
    return wallet.assets.reduce((sum, asset) => {
      const price = prices[asset.coinId]?.usd || 0;
      const value = asset.amount * price;
      return value >= minBalance ? sum + value : sum;
    }, 0);
  };

  // Management functions
  const addWallet = (name, shortId, chain) => {
    const newWallet = {
      id: Date.now().toString(),
      name,
      shortId,
      chain,
      enabled: true,
      assets: []
    };
    setWallets(prev => [...prev, newWallet]);
  };

  const deleteWallet = (walletId) => {
    setWallets(prev => prev.filter(w => w.id !== walletId));
  };

  const toggleWallet = (walletId) => {
    setWallets(prev => prev.map(w => 
      w.id === walletId ? { ...w, enabled: !w.enabled } : w
    ));
  };

  const addAsset = (walletId, coin, amount, chainLabel = '') => {
    setWallets(prev => prev.map(w => {
      if (w.id !== walletId) return w;
      const existing = w.assets.find(a => a.coinId === coin.id && a.chainLabel === chainLabel);
      if (existing) {
        return {
          ...w,
          assets: w.assets.map(a => 
            (a.coinId === coin.id && a.chainLabel === chainLabel) 
              ? { ...a, amount: a.amount + parseFloat(amount) } 
              : a
          )
        };
      }
      return {
        ...w,
        assets: [...w.assets, {
          coinId: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          amount: parseFloat(amount),
          chainLabel
        }]
      };
    }));
  };

  const updateAsset = (walletId, coinId, chainLabel, newAmount) => {
    setWallets(prev => prev.map(w => {
      if (w.id !== walletId) return w;
      return {
        ...w,
        assets: w.assets.map(a => 
          (a.coinId === coinId && a.chainLabel === chainLabel)
            ? { ...a, amount: parseFloat(newAmount) || 0 }
            : a
        )
      };
    }));
  };

  const deleteAsset = (walletId, coinId, chainLabel) => {
    setWallets(prev => prev.map(w => {
      if (w.id !== walletId) return w;
      return {
        ...w,
        assets: w.assets.filter(a => !(a.coinId === coinId && a.chainLabel === chainLabel))
      };
    }));
  };

  const addOtherHolding = (symbol, name, amount, manualPrice) => {
    setOtherHoldings(prev => [...prev, {
      id: Date.now().toString(),
      symbol,
      name,
      amount: parseFloat(amount),
      manualPrice: parseFloat(manualPrice)
    }]);
  };

  const deleteOtherHolding = (id) => {
    setOtherHoldings(prev => prev.filter(h => h.id !== id));
  };

  const addGoal = (name, target, color) => {
    setGoals(prev => [...prev, {
      id: Date.now().toString(),
      name,
      target: parseFloat(target),
      color
    }]);
  };

  const deleteGoal = (id) => {
    setGoals(prev => prev.filter(g => g.id !== id));
  };

  return (
    <div className="font-mono text-[13px] leading-relaxed bg-[#1a1625] text-[#e8e0f0] min-h-screen select-none" style={{ fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace" }}>
      <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      
      {/* Window Title Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#13111a] border-b border-[#2a2438]">
        <div className="flex items-center gap-2">
          <span className="text-[#9d8cc2]">📊</span>
          <button 
            onClick={() => setIsPinned(!isPinned)}
            className={`text-[#9d8cc2] hover:text-[#c9b8e8] ${isPinned ? 'text-[#ff6b9d]' : ''}`}
            title="Pin window"
          >
            📌
          </button>
          <button 
            onClick={() => setPrivacyMode(!privacyMode)}
            className="text-[#9d8cc2] hover:text-[#c9b8e8]"
            title="Toggle privacy"
          >
            {privacyMode ? '🔒' : '👁️'}
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button className="w-3 h-3 rounded-full bg-[#4ade80] hover:brightness-110" />
          <button className="w-3 h-3 rounded-full bg-[#fbbf24] hover:brightness-110" />
          <button className="w-3 h-3 rounded-full bg-[#ef4444] hover:brightness-110" />
        </div>
      </div>

      <div className="p-4">
        {/* Header */}
        <h1 className="text-center text-[15px] font-bold tracking-[0.2em] text-[#f0e6ff] mb-2">
          PERSONAL WALLET TRACKER
        </h1>
        
        {/* ETH / BTC Summary */}
        <div className="flex justify-center gap-6 text-[12px] text-[#9d8cc2] mb-4">
          <span>ETH: {privacyMode ? '*****' : calculations.ethTotal.toFixed(4)}</span>
          <span>BTC: {privacyMode ? '*****' : calculations.btcTotal.toFixed(4)}</span>
        </div>

        {/* Wallets */}
        <div className="space-y-4">
          {wallets.map((wallet) => (
            <div key={wallet.id} className={`${!wallet.enabled ? 'opacity-40' : ''}`}>
              {/* Wallet Header */}
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span 
                    className="cursor-pointer text-[#7c6a9e]"
                    onClick={() => toggleWallet(wallet.id)}
                  >
                    {wallet.enabled ? '▣' : '▢'}
                  </span>
                  <span className="text-[#ff9e64] font-semibold">
                    {wallet.name} ({wallet.shortId})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-[#7c6a9e]">({wallet.chain})</span>
                  <span className="text-[#4ade80]">▲</span>
                </div>
              </div>
              
              {/* Assets */}
              {wallet.enabled && (
                <div className="pl-5 space-y-0.5">
                  {wallet.assets
                    .filter(asset => {
                      const value = asset.amount * (prices[asset.coinId]?.usd || 0);
                      return value >= minBalance;
                    })
                    .map((asset, idx) => {
                      const value = asset.amount * (prices[asset.coinId]?.usd || 0);
                      return (
                        <div key={`${asset.coinId}-${asset.chainLabel}-${idx}`} className="flex justify-between text-[12px]">
                          <span className="text-[#c9b8e8]">
                            {asset.symbol}{asset.chainLabel ? ` (${asset.chainLabel})` : ''}:
                          </span>
                          <span className="text-[#9d8cc2]">{formatValue(value)}</span>
                        </div>
                      );
                    })}
                  <div className="flex justify-between text-[12px] text-[#7c6a9e] border-t border-[#2a2438] pt-0.5 mt-1">
                    <span>Wallet Total:</span>
                    <span>{formatValue(getWalletTotal(wallet))}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Other Holdings */}
        {otherHoldings.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#2a2438]">
            <div className="text-[11px] text-[#7c6a9e] tracking-wider mb-2">OTHER HOLDINGS</div>
            <div className="pl-2 space-y-0.5">
              {otherHoldings.map((holding) => {
                const value = holding.amount * (holding.manualPrice || 0);
                return (
                  <div key={holding.id} className="flex justify-between text-[12px]">
                    <span className="text-[#c9b8e8]">{holding.symbol}:</span>
                    <span className="text-[#9d8cc2]">{formatValue(value)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Totals */}
        <div className="mt-4 pt-3 border-t border-[#2a2438] space-y-2">
          <div className="flex justify-between">
            <span className="text-[#c9b8e8]">Total Value:</span>
            <span className="text-[#f0e6ff] font-bold">{formatValue(calculations.totalValue)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#c9b8e8]">% as Stables:</span>
            <span className="text-[#f0e6ff] font-bold">{formatPercent(calculations.stablePercentage)}</span>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="mt-4 pt-3 border-t border-[#2a2438] space-y-3">
          {goals.map((goal) => {
            const progress = Math.min((calculations.totalValue / goal.target) * 100, 100);
            return (
              <div key={goal.id}>
                <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-1">
                  PROGRESS: {goal.name}
                </div>
                <div className="h-4 bg-[#13111a] border border-[#2a2438] overflow-hidden">
                  <div 
                    className="h-full transition-all duration-500 flex items-center justify-end pr-1"
                    style={{ 
                      width: `${progress}%`,
                      background: `repeating-linear-gradient(90deg, ${goal.color}, ${goal.color} 2px, transparent 2px, transparent 4px)`
                    }}
                  >
                    {progress >= 20 && !privacyMode && (
                      <span className="text-[9px] text-[#13111a] font-bold">{progress.toFixed(0)}%</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-3 border-t border-[#2a2438] flex gap-2">
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-3 py-1.5 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[11px] border border-[#3a3448] transition-colors"
          >
            + Add
          </button>
          <button 
            onClick={fetchPrices}
            disabled={loading}
            className="px-3 py-1.5 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[11px] border border-[#3a3448] transition-colors disabled:opacity-50"
          >
            {loading ? '...' : '↻ Refresh'}
          </button>
          <button 
            onClick={() => setShowManageModal(true)}
            className="px-3 py-1.5 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[11px] border border-[#3a3448] transition-colors"
          >
            ⚙ Manage
          </button>
        </div>

        {/* Last Updated */}
        <div className="mt-3 text-[10px] text-[#5a4d73]">
          Last updated: {lastUpdate ? lastUpdate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'} ({formatIntervalText(refreshInterval)})
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1625] border border-[#3a3448] p-4 w-full max-w-xs">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[#f0e6ff] font-semibold">Add New</span>
              <button onClick={() => { setShowAddModal(false); setAddTarget(null); }} className="text-[#7c6a9e] hover:text-[#c9b8e8]">✕</button>
            </div>
            
            {!addTarget && (
              <div className="space-y-2">
                <button onClick={() => setAddTarget('wallet')} className="w-full text-left px-3 py-2 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[12px]">
                  + New Wallet
                </button>
                <button onClick={() => setAddTarget('asset')} className="w-full text-left px-3 py-2 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[12px]">
                  + Asset to Wallet
                </button>
                <button onClick={() => setAddTarget('token')} className="w-full text-left px-3 py-2 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[12px]">
                  + Custom Token / Price Source
                </button>
                <button onClick={() => setAddTarget('other')} className="w-full text-left px-3 py-2 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[12px]">
                  + Other Holding (Manual Price)
                </button>
                <button onClick={() => setAddTarget('goal')} className="w-full text-left px-3 py-2 bg-[#2a2438] hover:bg-[#3a3448] text-[#c9b8e8] text-[12px]">
                  + Goal
                </button>
              </div>
            )}

            {addTarget === 'wallet' && <AddWalletForm onAdd={addWallet} onClose={() => { setAddTarget(null); setShowAddModal(false); }} />}
            {addTarget === 'asset' && (
              <AddAssetForm 
                wallets={wallets} 
                onAdd={addAsset} 
                onClose={() => { setAddTarget(null); setShowAddModal(false); }}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                searchCoins={searchCoins}
                searchResults={searchResults}
                popularCoins={POPULAR_COINS}
                allTokens={allTokens}
              />
            )}
            {addTarget === 'token' && (
              <AddTokenForm 
                onAdd={(token) => setCustomTokens(prev => [...prev, token])} 
                onClose={() => { setAddTarget(null); setShowAddModal(false); }}
                existingTokens={allTokens}
              />
            )}
            {addTarget === 'other' && <AddOtherForm onAdd={addOtherHolding} onClose={() => { setAddTarget(null); setShowAddModal(false); }} />}
            {addTarget === 'goal' && <AddGoalForm onAdd={addGoal} onClose={() => { setAddTarget(null); setShowAddModal(false); }} />}
          </div>
        </div>
      )}

      {/* Manage Modal */}
      {showManageModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1625] border border-[#3a3448] p-4 w-full max-w-sm max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[#f0e6ff] font-semibold">Manage</span>
              <button onClick={() => setShowManageModal(false)} className="text-[#7c6a9e] hover:text-[#c9b8e8]">✕</button>
            </div>
            
            {/* Settings */}
            <div className="mb-4">
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">SETTINGS</div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#c9b8e8]">Min Balance ($)</span>
                  <input 
                    type="number"
                    value={minBalance}
                    onChange={(e) => setMinBalance(parseFloat(e.target.value) || 0)}
                    className="w-20 bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[11px] px-2 py-1"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#c9b8e8]">Refresh</span>
                  <select 
                    value={refreshInterval}
                    onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                    className="bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[11px] px-2 py-1"
                  >
                    <option value={60}>1 min</option>
                    <option value={300}>5 min</option>
                    <option value={900}>15 min</option>
                    <option value={1800}>30 min</option>
                    <option value={3600}>1 hr</option>
                    <option value={7200}>2 hr</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Wallets */}
            <div className="mb-4">
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">WALLETS</div>
              <div className="space-y-1">
                {wallets.map((wallet) => (
                  <div key={wallet.id} className="flex items-center justify-between bg-[#13111a] px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => toggleWallet(wallet.id)}
                        className={`text-[10px] ${wallet.enabled ? 'text-[#4ade80]' : 'text-[#7c6a9e]'}`}
                      >
                        {wallet.enabled ? '●' : '○'}
                      </button>
                      <span className="text-[11px] text-[#c9b8e8]">{wallet.name}</span>
                    </div>
                    <button 
                      onClick={() => deleteWallet(wallet.id)}
                      className="text-[#ef4444] hover:text-[#f87171] text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Other Holdings */}
            <div className="mb-4">
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">OTHER HOLDINGS</div>
              <div className="space-y-1">
                {otherHoldings.map((holding) => (
                  <div key={holding.id} className="flex items-center justify-between bg-[#13111a] px-2 py-1.5">
                    <span className="text-[11px] text-[#c9b8e8]">{holding.symbol}</span>
                    <button 
                      onClick={() => deleteOtherHolding(holding.id)}
                      className="text-[#ef4444] hover:text-[#f87171] text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Goals */}
            <div className="mb-4">
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">GOALS</div>
              <div className="space-y-1">
                {goals.map((goal) => (
                  <div key={goal.id} className="flex items-center justify-between bg-[#13111a] px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: goal.color }} />
                      <span className="text-[11px] text-[#c9b8e8]">{goal.name}</span>
                    </div>
                    <button 
                      onClick={() => deleteGoal(goal.id)}
                      className="text-[#ef4444] hover:text-[#f87171] text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Tokens */}
            <div className="mb-4">
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">CUSTOM TOKENS</div>
              {customTokens.length === 0 ? (
                <div className="text-[10px] text-[#5a4d73] italic px-2">No custom tokens added</div>
              ) : (
                <div className="space-y-1">
                  {customTokens.map((token) => (
                    <div key={token.id} className="flex items-center justify-between bg-[#13111a] px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#c9b8e8]">{token.symbol}</span>
                        <span className="text-[9px] text-[#5a4d73]">({token.source})</span>
                      </div>
                      <button 
                        onClick={() => setCustomTokens(prev => prev.filter(t => t.id !== token.id))}
                        className="text-[#ef4444] hover:text-[#f87171] text-[10px]"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Default Token List */}
            <div>
              <div className="text-[10px] text-[#7c6a9e] tracking-wider mb-2">DEFAULT TOKENS ({DEFAULT_TOKENS.length})</div>
              <div className="max-h-32 overflow-y-auto space-y-0.5">
                {DEFAULT_TOKENS.map((token) => (
                  <div key={token.id} className="flex items-center justify-between bg-[#13111a] px-2 py-1">
                    <span className="text-[10px] text-[#9d8cc2]">{token.symbol}</span>
                    <span className="text-[9px] text-[#5a4d73]">{token.id}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Form Components
function AddWalletForm({ onAdd, onClose }) {
  const [name, setName] = useState('');
  const [shortId, setShortId] = useState('');
  const [chain, setChain] = useState('Ethereum');

  const handleSubmit = () => {
    if (name && shortId) {
      onAdd(name, shortId, chain);
      onClose();
    }
  };

  return (
    <div className="space-y-3">
      <input 
        type="text" 
        placeholder="Wallet Name" 
        value={name} 
        onChange={(e) => setName(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="text" 
        placeholder="Short ID (e.g. Feb2)" 
        value={shortId} 
        onChange={(e) => setShortId(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <select 
        value={chain} 
        onChange={(e) => setChain(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      >
        <option>Ethereum</option>
        <option>Solana</option>
        <option>Bitcoin</option>
        <option>Arbitrum</option>
        <option>Base</option>
        <option>Polygon</option>
        <option>Multichain</option>
      </select>
      <button onClick={handleSubmit} className="w-full bg-[#4ade80] text-[#13111a] font-semibold py-2 text-[12px] hover:brightness-110">
        Add Wallet
      </button>
    </div>
  );
}

function AddAssetForm({ wallets, onAdd, onClose, searchQuery, setSearchQuery, searchCoins, searchResults, popularCoins, allTokens }) {
  const [selectedWallet, setSelectedWallet] = useState(wallets[0]?.id || '');
  const [selectedCoin, setSelectedCoin] = useState(null);
  const [amount, setAmount] = useState('');
  const [chainLabel, setChainLabel] = useState('');

  // Use allTokens if available, otherwise fall back to popularCoins
  const displayTokens = allTokens && allTokens.length > 0 ? allTokens : popularCoins;

  const handleSubmit = () => {
    if (selectedWallet && selectedCoin && amount) {
      onAdd(selectedWallet, selectedCoin, amount, chainLabel);
      onClose();
    }
  };

  return (
    <div className="space-y-3">
      <select 
        value={selectedWallet} 
        onChange={(e) => setSelectedWallet(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      >
        {wallets.map(w => (
          <option key={w.id} value={w.id}>{w.name}</option>
        ))}
      </select>
      
      <input 
        type="text" 
        placeholder="Search coin..." 
        value={searchQuery} 
        onChange={(e) => { setSearchQuery(e.target.value); searchCoins(e.target.value); }}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      
      <div className="max-h-40 overflow-y-auto">
        {(searchResults.length > 0 ? searchResults : displayTokens).slice(0, 10).map(coin => (
          <button 
            key={coin.id} 
            onClick={() => setSelectedCoin(coin)}
            className={`w-full text-left px-3 py-1.5 text-[11px] ${selectedCoin?.id === coin.id ? 'bg-[#3a3448] text-[#f0e6ff]' : 'bg-[#13111a] text-[#9d8cc2]'} hover:bg-[#2a2438]`}
          >
            {coin.symbol.toUpperCase()} - {coin.name}
          </button>
        ))}
      </div>
      
      <input 
        type="number" 
        placeholder="Amount" 
        value={amount} 
        onChange={(e) => setAmount(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      
      <input 
        type="text" 
        placeholder="Chain label (optional, e.g. Arb)" 
        value={chainLabel} 
        onChange={(e) => setChainLabel(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      
      <button onClick={handleSubmit} disabled={!selectedCoin || !amount} className="w-full bg-[#4ade80] text-[#13111a] font-semibold py-2 text-[12px] hover:brightness-110 disabled:opacity-50">
        Add Asset
      </button>
    </div>
  );
}

function AddOtherForm({ onAdd, onClose }) {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');

  const handleSubmit = () => {
    if (symbol && amount && price) {
      onAdd(symbol, name || symbol, amount, price);
      onClose();
    }
  };

  return (
    <div className="space-y-3">
      <input 
        type="text" 
        placeholder="Symbol (e.g. WLFI)" 
        value={symbol} 
        onChange={(e) => setSymbol(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="text" 
        placeholder="Name (optional)" 
        value={name} 
        onChange={(e) => setName(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="number" 
        placeholder="Amount" 
        value={amount} 
        onChange={(e) => setAmount(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="number" 
        placeholder="Manual Price ($)" 
        value={price} 
        onChange={(e) => setPrice(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <button onClick={handleSubmit} className="w-full bg-[#4ade80] text-[#13111a] font-semibold py-2 text-[12px] hover:brightness-110">
        Add Holding
      </button>
    </div>
  );
}

function AddTokenForm({ onAdd, onClose, existingTokens }) {
  const [coingeckoId, setCoingeckoId] = useState('');
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [source, setSource] = useState('coingecko');
  const [manualPrice, setManualPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const searchCoingecko = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const response = await fetch(`https://api.coingecko.com/api/v3/search?query=${query}`);
      const data = await response.json();
      setSearchResults(data.coins?.slice(0, 8) || []);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    }
    setIsSearching(false);
  };

  const selectCoin = (coin) => {
    setCoingeckoId(coin.id);
    setSymbol(coin.symbol.toUpperCase());
    setName(coin.name);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSubmit = () => {
    if (!symbol) return;
    
    // Check if token already exists
    if (existingTokens.find(t => t.id === coingeckoId || t.symbol.toLowerCase() === symbol.toLowerCase())) {
      alert('This token already exists in your list!');
      return;
    }

    const token = {
      id: coingeckoId || `custom-${symbol.toLowerCase()}-${Date.now()}`,
      symbol: symbol.toUpperCase(),
      name: name || symbol,
      source: source,
      ...(source === 'manual' && { manualPrice: parseFloat(manualPrice) || 0 })
    };
    
    onAdd(token);
    onClose();
  };

  return (
    <div className="space-y-3">
      <div className="text-[10px] text-[#7c6a9e] mb-1">
        Add a token from CoinGecko or with manual price
      </div>
      
      {/* Price Source */}
      <div>
        <label className="text-[10px] text-[#9d8cc2] block mb-1">Price Source</label>
        <select 
          value={source} 
          onChange={(e) => setSource(e.target.value)}
          className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
        >
          <option value="coingecko">CoinGecko (Auto)</option>
          <option value="manual">Manual Price</option>
        </select>
      </div>

      {source === 'coingecko' ? (
        <>
          {/* Search CoinGecko */}
          <div>
            <label className="text-[10px] text-[#9d8cc2] block mb-1">Search CoinGecko</label>
            <input 
              type="text" 
              placeholder="Search by name or symbol..." 
              value={searchQuery} 
              onChange={(e) => { setSearchQuery(e.target.value); searchCoingecko(e.target.value); }}
              className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
            />
          </div>
          
          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="max-h-32 overflow-y-auto border border-[#3a3448] bg-[#13111a]">
              {searchResults.map(coin => (
                <button 
                  key={coin.id} 
                  onClick={() => selectCoin(coin)}
                  className="w-full text-left px-3 py-1.5 text-[11px] text-[#9d8cc2] hover:bg-[#2a2438] border-b border-[#2a2438] last:border-0"
                >
                  <span className="text-[#c9b8e8] font-medium">{coin.symbol.toUpperCase()}</span>
                  <span className="text-[#7c6a9e]"> - {coin.name}</span>
                  <span className="text-[#5a4d73] text-[9px] ml-2">({coin.id})</span>
                </button>
              ))}
            </div>
          )}
          {isSearching && <div className="text-[10px] text-[#5a4d73]">Searching...</div>}

          {/* Or enter manually */}
          <div className="text-[10px] text-[#5a4d73] text-center">— or enter CoinGecko ID manually —</div>
          
          <input 
            type="text" 
            placeholder="CoinGecko ID (e.g. bitcoin, ethereum)" 
            value={coingeckoId} 
            onChange={(e) => setCoingeckoId(e.target.value)}
            className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
          />
        </>
      ) : (
        <>
          <input 
            type="number" 
            placeholder="Manual Price (USD)" 
            value={manualPrice} 
            onChange={(e) => setManualPrice(e.target.value)}
            className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
          />
        </>
      )}

      {/* Symbol & Name */}
      <input 
        type="text" 
        placeholder="Symbol (e.g. BTC)" 
        value={symbol} 
        onChange={(e) => setSymbol(e.target.value.toUpperCase())}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="text" 
        placeholder="Name (e.g. Bitcoin)" 
        value={name} 
        onChange={(e) => setName(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />

      <button 
        onClick={handleSubmit} 
        disabled={!symbol || (source === 'coingecko' && !coingeckoId)}
        className="w-full bg-[#4ade80] text-[#13111a] font-semibold py-2 text-[12px] hover:brightness-110 disabled:opacity-50"
      >
        Add Token
      </button>
      
      <div className="text-[9px] text-[#5a4d73]">
        Tip: Find the CoinGecko ID from the URL, e.g. coingecko.com/en/coins/<strong>bitcoin</strong>
      </div>
    </div>
  );
}

function AddGoalForm({ onAdd, onClose }) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [color, setColor] = useState('#ff6b9d');

  const handleSubmit = () => {
    if (name && target) {
      onAdd(name, target, color);
      onClose();
    }
  };

  return (
    <div className="space-y-3">
      <input 
        type="text" 
        placeholder="Goal Name" 
        value={name} 
        onChange={(e) => setName(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <input 
        type="number" 
        placeholder="Target Amount ($)" 
        value={target} 
        onChange={(e) => setTarget(e.target.value)}
        className="w-full bg-[#13111a] border border-[#3a3448] text-[#c9b8e8] text-[12px] px-3 py-2"
      />
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[#9d8cc2]">Color:</span>
        <input 
          type="color" 
          value={color} 
          onChange={(e) => setColor(e.target.value)}
          className="w-8 h-8 bg-transparent border-0 cursor-pointer"
        />
      </div>
      <button onClick={handleSubmit} className="w-full bg-[#4ade80] text-[#13111a] font-semibold py-2 text-[12px] hover:brightness-110">
        Add Goal
      </button>
    </div>
  );
}
