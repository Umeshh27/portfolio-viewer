import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface Holding {
  id: string;
  ticker: string;
  shareCount: number;
  purchasePrice: number;
}

interface PortfolioDashboardProps {
  trpc: any;
  onLogout: () => void;
}

interface StockPrice {
  price: number;
  history: number[];
  timestamp: number;
}

export default function PortfolioDashboard({
  trpc,
  onLogout,
}: PortfolioDashboardProps) {
  const holdingsQuery = trpc.holding.list.useQuery();
  const addHoldingMutation = trpc.holding.add.useMutation();
  const removeHoldingMutation = trpc.holding.remove.useMutation();

  const [newTicker, setNewTicker] = useState('');
  const [newShares, setNewShares] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [forceStale, setForceStale] = useState(false);

  const [prices, setPrices] = useState<Record<string, StockPrice>>({
    AAPL: {
      price: 175.40,
      history: [170, 172.5, 171.2, 173.8, 172.9, 174.5, 175.4],
      timestamp: Date.now(),
    },
    GOOGL: {
      price: 145.20,
      history: [142.1, 141.5, 143.9, 144.1, 143.2, 144.8, 145.2],
      timestamp: Date.now(),
    },
    MSFT: {
      price: 415.60,
      history: [405, 408.2, 412.5, 410.9, 413.4, 412.8, 415.6],
      timestamp: Date.now(),
    },
    TSLA: {
      price: 170.80,
      history: [180.5, 178.2, 176.4, 172.5, 175.1, 169.8, 170.8],
      timestamp: Date.now(),
    },
    AMZN: {
      price: 182.30,
      history: [178, 179.5, 181.2, 180.4, 181.9, 183.1, 182.3],
      timestamp: Date.now(),
    },
  });

  // Price fluctuation simulation every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices((prev) => {
        const nextPrices = { ...prev };
        const oneHour = 60 * 60 * 1000;
        const currentTimestamp = forceStale
          ? Date.now() - (2 * oneHour)
          : Date.now();

        Object.keys(nextPrices).forEach((ticker) => {
          const info = nextPrices[ticker];
          const pct = 1 + (Math.random() * 0.04 - 0.02);
          const nextPrice = Number((info.price * pct).toFixed(2));
          const nextHistory = [...info.history, nextPrice].slice(-8);

          nextPrices[ticker] = {
            price: nextPrice,
            history: nextHistory,
            timestamp: currentTimestamp,
          };
        });
        return nextPrices;
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [forceStale]);

  const handleAddHolding = async () => {
    if (!newTicker || !newShares || !newPrice) {
      Alert.alert('Validation Error', 'Please fill in all fields.');
      return;
    }

    const shareCount = parseFloat(newShares);
    const purchasePrice = parseFloat(newPrice);

    if (isNaN(shareCount) || shareCount <= 0) {
      Alert.alert('Validation Error', 'Share count must be positive.');
      return;
    }
    if (isNaN(purchasePrice) || purchasePrice <= 0) {
      Alert.alert('Validation Error', 'Purchase price must be positive.');
      return;
    }

    setIsAdding(true);
    try {
      const tickerUpper = newTicker.trim().toUpperCase();
      await addHoldingMutation.mutateAsync({
        ticker: tickerUpper,
        shareCount,
        purchasePrice,
      });

      if (!prices[tickerUpper]) {
        setPrices((prev) => ({
          ...prev,
          [tickerUpper]: {
            price: purchasePrice,
            history: [
              purchasePrice * 0.95,
              purchasePrice * 0.97,
              purchasePrice * 0.96,
              purchasePrice * 1.01,
              purchasePrice,
            ],
            timestamp: Date.now(),
          },
        }));
      }

      setNewTicker('');
      setNewShares('');
      setNewPrice('');
      holdingsQuery.refetch();
      Alert.alert('Success', `Added holding for ${tickerUpper}`);
    } catch (err: any) {
      console.error('Error adding holding:', err);
      Alert.alert('Error', err.message || 'Failed to add holding.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveHolding = async (id: string, ticker: string) => {
    Alert.alert(
      'Remove Holding',
      `Are you sure you want to remove your ${ticker} holding?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeHoldingMutation.mutateAsync({ id });
              holdingsQuery.refetch();
            } catch (err: any) {
              console.error('Error removing holding:', err);
              Alert.alert('Error', err.message || 'Failed to remove holding.');
            }
          },
        },
      ]
    );
  };

  const generateSparklinePath = (history: number[], width: number, height: number) => {
    if (!history || history.length < 2) return '';
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = max - min === 0 ? 1 : max - min;

    return history
      .map((val, idx) => {
        const x = (idx / (history.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const holdings: Holding[] = holdingsQuery.data || [];
  let totalPortfolioValue = 0;
  let totalCost = 0;

  holdings.forEach((h) => {
    const feed = prices[h.ticker];
    const currentPrice = feed ? feed.price : h.purchasePrice;
    totalPortfolioValue += h.shareCount * currentPrice;
    totalCost += h.shareCount * h.purchasePrice;
  });

  const totalGainLoss = totalPortfolioValue - totalCost;
  const gainPct = totalCost === 0 ? 0 : (totalGainLoss / totalCost) * 100;
  const isOverallProfit = totalGainLoss >= 0;

  const isStale = (timestamp: number) => {
    return Date.now() - timestamp > 3600 * 1000;
  };

  return (
    <View
      data-testid="portfolio-dashboard"
      testID="portfolio-dashboard"
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.brandRow}>
            <View style={styles.brandDot} />
            <Text style={styles.brandName}>MicroVest</Text>
          </View>
          <Text style={styles.headerTitle}>Portfolio</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

        {/* Portfolio Value Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total Value</Text>
          <Text style={styles.balanceValue}>
            ${totalPortfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <View style={styles.gainRow}>
            <View style={[styles.badge, {
              backgroundColor: isOverallProfit ? 'rgba(76, 175, 80, 0.12)' : 'rgba(229, 115, 115, 0.12)',
            }]}>
              <Text style={[styles.badgeText, {
                color: isOverallProfit ? '#66bb6a' : '#e57373',
              }]}>
                {isOverallProfit ? '↑' : '↓'} ${Math.abs(totalGainLoss).toFixed(2)} ({isOverallProfit ? '+' : ''}{gainPct.toFixed(2)}%)
              </Text>
            </View>
            <Text style={styles.costBasis}>
              Cost basis: ${totalCost.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* E2E Testing Controls */}
        <View style={styles.debugCard}>
          <View style={styles.debugHeader}>
            <Text style={styles.debugTitle}>Testing Controls</Text>
            <View style={styles.debugBadge}>
              <Text style={styles.debugBadgeText}>DEV</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.debugButton, forceStale && styles.debugButtonActive]}
            onPress={() => setForceStale(!forceStale)}
          >
            <Text style={[styles.debugButtonText, forceStale && styles.debugButtonTextActive]}>
              {forceStale ? '● Prices set to stale — tap to reset' : '○ Mock Stale Prices (> 1 Hour)'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Holdings Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Holdings</Text>
          <Text style={styles.holdingCount}>{holdings.length} assets</Text>
        </View>

        {holdingsQuery.isLoading ? (
          <ActivityIndicator size="large" color="#c9a54e" style={{ marginVertical: 40 }} />
        ) : holdings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyText}>No holdings yet</Text>
            <Text style={styles.emptySubtext}>Add your first asset below to start tracking.</Text>
          </View>
        ) : (
          holdings.map((holding) => {
            const priceInfo = prices[holding.ticker];
            const currentPrice = priceInfo ? priceInfo.price : holding.purchasePrice;
            const currentVal = holding.shareCount * currentPrice;
            const holdingCost = holding.shareCount * holding.purchasePrice;
            const holdingGainLoss = currentVal - holdingCost;
            const isProfit = holdingGainLoss >= 0;
            const priceTimestamp = priceInfo ? priceInfo.timestamp : Date.now();
            const stalePrice = isStale(priceTimestamp);

            return (
              <View key={holding.id} style={styles.holdingItem}>
                <View style={styles.holdingMainRow}>
                  {/* Left: Ticker + Shares */}
                  <View style={styles.holdingLabelCol}>
                    <View style={styles.tickerRow}>
                      <View style={[styles.tickerDot, { backgroundColor: isProfit ? '#66bb6a' : '#e57373' }]} />
                      <Text
                        data-testid={`ticker-${holding.ticker}`}
                        testID={`ticker-${holding.ticker}`}
                        style={styles.holdingTicker}
                      >
                        {holding.ticker}
                      </Text>
                    </View>
                    <Text style={styles.holdingShares}>
                      {holding.shareCount} shares · ${holding.purchasePrice.toFixed(2)} avg
                    </Text>
                  </View>

                  {/* Center: Sparkline */}
                  {priceInfo && priceInfo.history && (
                    <View
                      data-testid={`sparkline-container-${holding.ticker}`}
                      testID={`sparkline-container-${holding.ticker}`}
                      style={styles.sparklineContainer}
                    >
                      <Svg width={80} height={28}>
                        <Path
                          d={generateSparklinePath(priceInfo.history, 80, 28)}
                          fill="none"
                          stroke={isProfit ? '#66bb6a' : '#e57373'}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Svg>
                    </View>
                  )}

                  {/* Right: Value + Gain/Loss */}
                  <View style={styles.holdingValueCol}>
                    <Text
                      data-testid={`current-value-${holding.ticker}`}
                      testID={`current-value-${holding.ticker}`}
                      style={styles.holdingValue}
                    >
                      ${currentVal.toFixed(2)}
                    </Text>
                    <Text
                      data-testid={`gain-loss-${holding.ticker}`}
                      testID={`gain-loss-${holding.ticker}`}
                      style={[styles.holdingGain, { color: isProfit ? '#66bb6a' : '#e57373' }]}
                    >
                      {isProfit ? '+' : ''}{holdingGainLoss.toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Footer */}
                <View style={styles.holdingFooter}>
                  <View style={{ flex: 1 }}>
                    {stalePrice && (
                      <View
                        data-testid={`stale-indicator-${holding.ticker}`}
                        testID={`stale-indicator-${holding.ticker}`}
                        style={styles.staleIndicator}
                      >
                        <Text style={styles.staleText}>⚠ Price data is stale</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleRemoveHolding(holding.id, holding.ticker)}
                  >
                    <Text style={styles.deleteBtnText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Add Holding Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Add Holding</Text>
          <View style={styles.formRow}>
            <View style={styles.formCol}>
              <Text style={styles.formLabel}>Symbol</Text>
              <TextInput
                style={styles.formInput}
                placeholder="AAPL"
                placeholderTextColor="#4a4f63"
                value={newTicker}
                onChangeText={setNewTicker}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>
            <View style={styles.formCol}>
              <Text style={styles.formLabel}>Shares</Text>
              <TextInput
                style={styles.formInput}
                placeholder="10"
                placeholderTextColor="#4a4f63"
                value={newShares}
                onChangeText={setNewShares}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.formCol}>
              <Text style={styles.formLabel}>Cost/Share</Text>
              <TextInput
                style={styles.formInput}
                placeholder="175.00"
                placeholderTextColor="#4a4f63"
                value={newPrice}
                onChangeText={setNewPrice}
                keyboardType="numeric"
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.addButton, isAdding && { opacity: 0.7 }]}
            onPress={handleAddHolding}
            disabled={isAdding}
          >
            {isAdding ? (
              <ActivityIndicator color="#141821" />
            ) : (
              <Text style={styles.addButtonText}>Add to Portfolio</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141821',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 52,
    paddingHorizontal: 24,
    paddingBottom: 18,
    backgroundColor: '#1a1e2c',
    borderBottomWidth: 1,
    borderColor: '#2d3348',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#c9a54e',
    marginRight: 6,
  },
  brandName: {
    color: '#c9a54e',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerTitle: {
    color: '#f0ece2',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  logoutBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2d3348',
    backgroundColor: '#1e2230',
  },
  logoutText: {
    color: '#8a8f9e',
    fontWeight: '600',
    fontSize: 13,
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
  },

  /* Balance Card */
  balanceCard: {
    backgroundColor: '#1e2230',
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2d3348',
    marginBottom: 16,
  },
  balanceLabel: {
    color: '#6b7186',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  balanceValue: {
    color: '#f0ece2',
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: 12,
  },
  gainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  costBasis: {
    color: '#4a4f63',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 10,
  },

  /* Debug Controls */
  debugCard: {
    backgroundColor: '#1a1e2c',
    borderWidth: 1,
    borderColor: '#2d3348',
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
  },
  debugHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  debugTitle: {
    color: '#6b7186',
    fontSize: 13,
    fontWeight: '600',
  },
  debugBadge: {
    backgroundColor: 'rgba(201, 165, 78, 0.15)',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  debugBadgeText: {
    color: '#c9a54e',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  debugButton: {
    borderWidth: 1,
    borderColor: '#2d3348',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  debugButtonActive: {
    backgroundColor: 'rgba(229, 115, 115, 0.12)',
    borderColor: '#e57373',
  },
  debugButtonText: {
    color: '#6b7186',
    fontWeight: '600',
    fontSize: 13,
  },
  debugButtonTextActive: {
    color: '#e57373',
  },

  /* Section Header */
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    color: '#f0ece2',
    fontSize: 18,
    fontWeight: '700',
  },
  holdingCount: {
    color: '#4a4f63',
    fontSize: 13,
    fontWeight: '500',
  },

  /* Empty state */
  emptyContainer: {
    backgroundColor: '#1e2230',
    borderRadius: 18,
    padding: 40,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2d3348',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyText: {
    color: '#f0ece2',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptySubtext: {
    color: '#6b7186',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  /* Holding Card */
  holdingItem: {
    backgroundColor: '#1e2230',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2d3348',
    padding: 18,
    marginBottom: 10,
  },
  holdingMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  holdingLabelCol: {
    flex: 2.5,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tickerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 7,
  },
  holdingTicker: {
    color: '#f0ece2',
    fontSize: 17,
    fontWeight: '700',
  },
  holdingShares: {
    color: '#6b7186',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 14,
  },
  sparklineContainer: {
    flex: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holdingValueCol: {
    flex: 2.2,
    alignItems: 'flex-end',
  },
  holdingValue: {
    color: '#f0ece2',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  holdingGain: {
    fontSize: 12,
    fontWeight: '600',
  },
  holdingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#252a3a',
  },
  staleIndicator: {
    backgroundColor: 'rgba(255, 167, 38, 0.1)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255, 167, 38, 0.2)',
  },
  staleText: {
    color: '#ffa726',
    fontSize: 11,
    fontWeight: '600',
  },
  deleteBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  deleteBtnText: {
    color: '#e57373',
    fontSize: 12,
    fontWeight: '600',
  },

  /* Form Card */
  formCard: {
    backgroundColor: '#1e2230',
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2d3348',
    marginTop: 14,
  },
  formTitle: {
    color: '#f0ece2',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 18,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  formCol: {
    flex: 1,
    marginHorizontal: 4,
  },
  formLabel: {
    color: '#6b7186',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: '#141821',
    borderWidth: 1,
    borderColor: '#2d3348',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#f0ece2',
    fontSize: 14,
    fontWeight: '500',
  },
  addButton: {
    backgroundColor: '#c9a54e',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#141821',
    fontSize: 14,
    fontWeight: '700',
  },
});
